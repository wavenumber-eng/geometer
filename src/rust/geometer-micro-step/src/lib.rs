//! Pure-Rust Micro-STEP AP242/AP214 2.5D B-Rep and instanced assembly writer.
//!
//! Emits watertight 2-manifold ISO 10303-21 STEP files using analytic surfaces
//! (`PLANE`, `CYLINDRICAL_SURFACE`) and analytic curves (`LINE`, `CIRCLE`),
//! with optional canonical shape deduplication, assembly instancing via
//! `NEXT_ASSEMBLY_USAGE_OCCURRENCE` + `ITEM_DEFINED_TRANSFORMATION`, and
//! surface opacity via `SURFACE_STYLE_TRANSPARENT`.
//!
//! Zero external dependencies (Rust standard library only).

use std::fmt;
use std::io;
use std::path::PathBuf;

mod rings;
mod writer;

pub use rings::{arc_sweep_rad, disk_to_ring, dist2d, reverse_ring, ring_signed_area};
pub use writer::{build_micro_step, write_micro_step};

/// Error returned by [`StepRing::new`], [`build_micro_step`], and [`write_micro_step`].
#[derive(Debug)]
pub enum MicroStepError {
    /// A [`StepRing`] had fewer than 2 vertices or mismatched `points`/`segs` lengths.
    InvalidRing(String),
    /// An extrusion body had non-positive thickness (`z1 <= z0`).
    InvalidThickness { z0: f64, z1: f64 },
    /// Writing the STEP output file failed.
    Io { path: PathBuf, source: io::Error },
}

impl fmt::Display for MicroStepError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::InvalidRing(msg) => f.write_str(msg),
            Self::InvalidThickness { z0, z1 } => {
                write!(f, "Extrusion requires z1 > z0 (got z0={z0}, z1={z1})")
            }
            Self::Io { path, source } => write!(f, "I/O error for {}: {source}", path.display()),
        }
    }
}

impl std::error::Error for MicroStepError {
    fn source(&self) -> Option<&(dyn std::error::Error + 'static)> {
        match self {
            Self::Io { source, .. } => Some(source),
            Self::InvalidRing(_) | Self::InvalidThickness { .. } => None,
        }
    }
}

/// 2D point in millimetres.
pub type StepPoint2D = [f64; 2];

/// Normalized sRGB color tuple with channels in `0.0..=1.0`.
pub type RgbColor = [f64; 3];

/// Supported ISO 10303-21 application protocol schemas.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub enum StepSchema {
    /// ISO 10303-242 (Managed Model Based 3D Engineering).
    #[default]
    Ap242,
    /// ISO 10303-214 (Automotive Design).
    Ap214,
}

impl StepSchema {
    /// Canonical lowercase schema name (`"ap242"` or `"ap214"`).
    #[must_use]
    pub const fn as_str(self) -> &'static str {
        match self {
            Self::Ap242 => "ap242",
            Self::Ap214 => "ap214",
        }
    }
}

/// Circular arc segment from vertex `i` to vertex `i + 1` in a [`StepRing`].
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct StepArcSegment {
    pub center: StepPoint2D,
    pub clockwise: bool,
}

impl StepArcSegment {
    /// Create a circular arc segment.
    #[must_use]
    pub const fn new(center: StepPoint2D, clockwise: bool) -> Self {
        Self { center, clockwise }
    }
}

/// Closed 2D loop of vertices and outgoing line (`None`) or arc (`Some`) segments.
#[derive(Debug, Clone, PartialEq)]
pub struct StepRing {
    pub(crate) points: Vec<StepPoint2D>,
    pub(crate) segs: Vec<Option<StepArcSegment>>,
}

impl StepRing {
    /// Create a new closed 2D ring after verifying vertex/segment lengths match.
    ///
    /// # Errors
    ///
    /// Returns [`MicroStepError::InvalidRing`] when `points.len() != segs.len()` or `points.len() < 2`.
    pub fn new(
        points: Vec<StepPoint2D>,
        segs: Vec<Option<StepArcSegment>>,
    ) -> Result<Self, MicroStepError> {
        if points.len() != segs.len() {
            return Err(MicroStepError::InvalidRing(format!(
                "StepRing points ({}) and segs ({}) must have equal length",
                points.len(),
                segs.len()
            )));
        }
        if points.len() < 2 {
            return Err(MicroStepError::InvalidRing(
                "StepRing requires at least 2 vertices".to_owned(),
            ));
        }
        Ok(Self { points, segs })
    }

    /// Create a polygon ring with straight edges only.
    #[must_use]
    pub fn polygon(points: Vec<StepPoint2D>) -> Option<Self> {
        if points.len() < 3 {
            return None;
        }
        let segs = vec![None; points.len()];
        Some(Self { points, segs })
    }

    /// Ordered 2D ring vertices in millimetres.
    #[must_use]
    pub fn points(&self) -> &[StepPoint2D] {
        &self.points
    }

    /// Outgoing segment descriptors aligned 1:1 with [`Self::points`].
    #[must_use]
    pub fn segs(&self) -> &[Option<StepArcSegment>] {
        &self.segs
    }
}

/// Analytic circular disk centered at `(cx, cy)` in millimetres.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct StepDisk {
    pub cx: f64,
    pub cy: f64,
    pub radius: f64,
}

/// Analytic circular annulus centered at `(cx, cy)` in millimetres.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct StepAnnulus {
    pub cx: f64,
    pub cy: f64,
    pub outer_radius: f64,
    pub inner_radius: f64,
}

/// Analytic 2D planar region with one outer ring and optional inner holes.
#[derive(Debug, Clone, PartialEq)]
pub struct StepExtrusionProfile {
    pub outer: StepRing,
    pub holes: Vec<StepRing>,
}

/// Supported 2D analytic extrusion shapes.
#[derive(Debug, Clone, PartialEq)]
pub enum StepShape2D {
    Disk(StepDisk),
    Annulus(StepAnnulus),
    Profile(StepExtrusionProfile),
}

/// Rigid 2D-in-3D placement transform (translation in mm, Z rotation in degrees).
#[derive(Debug, Clone, Copy, PartialEq, Default)]
pub struct StepTransform2D {
    pub x: f64,
    pub y: f64,
    pub z: f64,
    pub rotation_deg: f64,
}

/// Reusable canonical B-Rep prototype for explicit assembly instancing.
#[derive(Debug, Clone, PartialEq)]
pub struct StepPrototype {
    pub id: String,
    pub name: String,
    pub color_rgb: RgbColor,
    /// Surface opacity from `0.0` (transparent) to `1.0` (opaque).
    pub opacity: f64,
    pub z0_mm: f64,
    pub z1_mm: f64,
    pub shapes: Vec<StepShape2D>,
}

impl StepPrototype {
    /// Construct an opaque reusable prototype.
    #[must_use]
    pub fn opaque(
        id: impl Into<String>,
        name: impl Into<String>,
        color_rgb: RgbColor,
        z0_mm: f64,
        z1_mm: f64,
        shapes: Vec<StepShape2D>,
    ) -> Self {
        Self {
            id: id.into(),
            name: name.into(),
            color_rgb,
            opacity: 1.0,
            z0_mm,
            z1_mm,
            shapes,
        }
    }
}

/// One placed occurrence of a [`StepPrototype`].
#[derive(Debug, Clone, PartialEq)]
pub struct StepInstance {
    pub prototype: StepPrototype,
    pub transform: StepTransform2D,
    pub name: String,
}

/// Named extruded body or hierarchical sub-assembly.
#[derive(Debug, Clone, PartialEq)]
pub struct StepBody {
    pub name: String,
    pub color_rgb: RgbColor,
    /// Surface opacity from `0.0` (transparent) to `1.0` (opaque).
    pub opacity: f64,
    pub z0_mm: f64,
    pub z1_mm: f64,
    pub shapes: Vec<StepShape2D>,
    pub instances: Vec<StepInstance>,
    pub children: Vec<StepBody>,
}

impl StepBody {
    /// Construct an opaque leaf body with shapes only.
    #[must_use]
    pub fn leaf(
        name: impl Into<String>,
        color_rgb: RgbColor,
        z0_mm: f64,
        z1_mm: f64,
        shapes: Vec<StepShape2D>,
    ) -> Self {
        Self {
            name: name.into(),
            color_rgb,
            opacity: 1.0,
            z0_mm,
            z1_mm,
            shapes,
            instances: Vec::new(),
            children: Vec::new(),
        }
    }

    /// Return this body with an explicit opacity clamped to `0.0..=1.0`.
    #[must_use]
    pub fn with_opacity(mut self, opacity: f64) -> Self {
        self.opacity = opacity.clamp(0.0, 1.0);
        self
    }
}

/// Summary metrics returned alongside emitted STEP text.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct MicroStepStats {
    pub schema: StepSchema,
    pub entity_count: usize,
    pub solid_count: usize,
    pub prototype_count: usize,
    pub instance_count: usize,
    pub unique_solid_count: usize,
    pub byte_length: usize,
}

/// Options controlling Micro-STEP emission.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct MicroStepBuildOptions {
    pub schema: StepSchema,
    pub enable_instancing: bool,
    pub min_instance_count: usize,
}

impl Default for MicroStepBuildOptions {
    fn default() -> Self {
        Self {
            schema: StepSchema::Ap242,
            enable_instancing: true,
            min_instance_count: 2,
        }
    }
}

/// Parse an `#RRGGBB` or `#RGB` hex color string into normalized sRGB channels.
#[must_use]
pub fn parse_hex_color(raw: Option<&str>, fallback: RgbColor) -> RgbColor {
    let Some(text) = raw.map(str::trim) else {
        return fallback;
    };
    let hex = text.strip_prefix('#').unwrap_or(text);
    if !hex.is_ascii() {
        return fallback;
    }
    if hex.len() == 6 {
        if let (Ok(r), Ok(g), Ok(b)) = (
            u8::from_str_radix(&hex[0..2], 16),
            u8::from_str_radix(&hex[2..4], 16),
            u8::from_str_radix(&hex[4..6], 16),
        ) {
            return [
                f64::from(r) / 255.0,
                f64::from(g) / 255.0,
                f64::from(b) / 255.0,
            ];
        }
    } else if hex.len() == 3
        && let (Ok(r), Ok(g), Ok(b)) = (
            u8::from_str_radix(&hex[0..1], 16),
            u8::from_str_radix(&hex[1..2], 16),
            u8::from_str_radix(&hex[2..3], 16),
        )
    {
        return [
            f64::from(r * 17) / 255.0,
            f64::from(g * 17) / 255.0,
            f64::from(b * 17) / 255.0,
        ];
    }
    fallback
}
