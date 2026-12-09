//! Streaming ISO 10303-21 AP242/AP214 STEP B-Rep and instanced assembly writer.

use std::collections::HashMap;
use std::fmt::Write as _;
use std::fs;
use std::path::Path;
use std::time::{SystemTime, UNIX_EPOCH};

use crate::rings::{
    ShapeCanonKey, canonicalize_shape, dist2d, fmt_color, fmt_num, quantize, shape_to_rings,
    step_str,
};
use crate::{
    MicroStepBuildOptions, MicroStepError, MicroStepStats, RgbColor, StepBody, StepPrototype,
    StepRing, StepSchema, StepShape2D, StepTransform2D,
};

type ColorKey = (i32, i32, i32, i32);
type AutoGroupKey = (ColorKey, (i64, i64), ShapeCanonKey);
type PrescanEntry = Option<(AutoGroupKey, StepShape2D, StepTransform2D)>;
type Vec3Key = (i64, i64, i64);

#[allow(
    clippy::cast_possible_truncation,
    reason = "finite coordinates in mm scaled by 1e6 fit comfortably in i64"
)]
fn quantize6(v: f64) -> i64 {
    if !v.is_finite() || v.abs() < 5e-10 {
        0
    } else {
        (v * 1_000_000.0).round() as i64
    }
}

#[allow(
    clippy::cast_possible_truncation,
    reason = "clamped 0..=10000 fits comfortably in i32"
)]
fn color_key(rgb: RgbColor, opacity: f64) -> ColorKey {
    (
        (rgb[0].clamp(0.0, 1.0) * 10_000.0).round() as i32,
        (rgb[1].clamp(0.0, 1.0) * 10_000.0).round() as i32,
        (rgb[2].clamp(0.0, 1.0) * 10_000.0).round() as i32,
        (opacity.clamp(0.0, 1.0) * 10_000.0).round() as i32,
    )
}

fn join_refs(ids: &[usize]) -> String {
    let mut out = String::with_capacity(ids.len() * 8);
    for (idx, id) in ids.iter().enumerate() {
        if idx > 0 {
            out.push(',');
        }
        let _ = write!(out, "#{id}");
    }
    out
}

/// Format current UTC wall clock as ISO-8601 `YYYY-MM-DDTHH:MM:SS` using `std` only.
fn utc_iso8601_now() -> String {
    let secs = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_or(0_i64, |d| i64::try_from(d.as_secs()).unwrap_or(0));
    let days = secs.div_euclid(86_400);
    let sod = secs.rem_euclid(86_400);
    let (hour, minute, second) = (sod / 3600, (sod % 3600) / 60, sod % 60);
    // Howard Hinnant civil-from-days algorithm (Gregorian proleptic calendar).
    let z = days + 719_468;
    let era = z.div_euclid(146_097);
    let doe = z.rem_euclid(146_097);
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
    let y = yoe + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let day = doy - (153 * mp + 2) / 5 + 1;
    let month = if mp < 10 { mp + 3 } else { mp - 9 };
    let year = y + i64::from(month <= 2);
    format!("{year:04}-{month:02}-{day:02}T{hour:02}:{minute:02}:{second:02}")
}

struct StepBuilder {
    schema: StepSchema,
    lines: Vec<String>,
    next_id: usize,
    products: Vec<usize>,
    dir_cache: HashMap<Vec3Key, usize>,
    pt_cache: HashMap<Vec3Key, usize>,
    style_cache: HashMap<ColorKey, usize>,
    prod_ctx_id: usize,
    pdc_id: usize,
    geom_ctx_id: usize,
    dir_z_pos_id: usize,
    dir_z_neg_id: usize,
    dir_x_pos_id: usize,
    origin_ax_id: usize,
}

impl StepBuilder {
    fn new(schema: StepSchema) -> Self {
        let mut builder = Self {
            schema,
            lines: Vec::with_capacity(512),
            next_id: 1,
            products: Vec::new(),
            dir_cache: HashMap::new(),
            pt_cache: HashMap::new(),
            style_cache: HashMap::new(),
            prod_ctx_id: 0,
            pdc_id: 0,
            geom_ctx_id: 0,
            dir_z_pos_id: 0,
            dir_z_neg_id: 0,
            dir_x_pos_id: 0,
            origin_ax_id: 0,
        };
        builder.init_boilerplate();
        builder
    }

    const fn entity_count(&self) -> usize {
        self.next_id - 1
    }

    fn emit(&mut self, body: String) -> usize {
        let eid = self.next_id;
        self.next_id += 1;
        self.lines.push(format!("#{eid}={body};"));
        eid
    }

    fn init_boilerplate(&mut self) {
        let app_ctx_id = match self.schema {
            StepSchema::Ap242 => {
                let id = self
                    .emit("APPLICATION_CONTEXT('managed model based 3d engineering')".to_owned());
                self.emit(format!(
                    "APPLICATION_PROTOCOL_DEFINITION('international standard',\
                     'ap242_managed_model_based_3d_engineering',2011,#{id})"
                ));
                id
            }
            StepSchema::Ap214 => {
                let id = self.emit(
                    "APPLICATION_CONTEXT('core data for automotive mechanical design processes')"
                        .to_owned(),
                );
                self.emit(format!(
                    "APPLICATION_PROTOCOL_DEFINITION('international standard',\
                     'automotive_design',2000,#{id})"
                ));
                id
            }
        };

        self.prod_ctx_id = self.emit(format!("PRODUCT_CONTEXT('',#{app_ctx_id},'mechanical')"));
        self.pdc_id = self.emit(format!(
            "PRODUCT_DEFINITION_CONTEXT('part definition',#{app_ctx_id},'design')"
        ));

        let len_u = self.emit("(LENGTH_UNIT()NAMED_UNIT(*)SI_UNIT(.MILLI.,.METRE.))".to_owned());
        let ang_u = self.emit("(NAMED_UNIT(*)PLANE_ANGLE_UNIT()SI_UNIT($,.RADIAN.))".to_owned());
        let sang_u =
            self.emit("(NAMED_UNIT(*)SI_UNIT($,.STERADIAN.)SOLID_ANGLE_UNIT())".to_owned());
        let unc = self.emit(format!(
            "UNCERTAINTY_MEASURE_WITH_UNIT(LENGTH_MEASURE(1.E-05),#{len_u},\
             'distance_accuracy_value','confusion accuracy')"
        ));
        self.geom_ctx_id = self.emit(format!(
            "(GEOMETRIC_REPRESENTATION_CONTEXT(3)\
             GLOBAL_UNCERTAINTY_ASSIGNED_CONTEXT((#{unc}))\
             GLOBAL_UNIT_ASSIGNED_CONTEXT((#{len_u},#{ang_u},#{sang_u}))\
             REPRESENTATION_CONTEXT('Context #1','3D Context with UNIT and UNCERTAINTY'))"
        ));

        let origin_pt_id = self.point(0.0, 0.0, 0.0);
        self.dir_z_pos_id = self.direction(0.0, 0.0, 1.0);
        self.dir_z_neg_id = self.direction(0.0, 0.0, -1.0);
        self.dir_x_pos_id = self.direction(1.0, 0.0, 0.0);
        self.origin_ax_id = self.axis2(origin_pt_id, self.dir_z_pos_id, self.dir_x_pos_id);
    }

    fn point(&mut self, x: f64, y: f64, z: f64) -> usize {
        let key = (quantize6(x), quantize6(y), quantize6(z));
        if let Some(&eid) = self.pt_cache.get(&key) {
            return eid;
        }
        let eid = self.emit(format!(
            "CARTESIAN_POINT('',({},{},{}))",
            fmt_num(x),
            fmt_num(y),
            fmt_num(z)
        ));
        self.pt_cache.insert(key, eid);
        eid
    }

    fn direction(&mut self, dx: f64, dy: f64, dz: f64) -> usize {
        let key = (quantize6(dx), quantize6(dy), quantize6(dz));
        if let Some(&eid) = self.dir_cache.get(&key) {
            return eid;
        }
        let eid = self.emit(format!(
            "DIRECTION('',({},{},{}))",
            fmt_num(dx),
            fmt_num(dy),
            fmt_num(dz)
        ));
        self.dir_cache.insert(key, eid);
        eid
    }

    fn axis2(&mut self, origin_id: usize, axis_dir_id: usize, ref_dir_id: usize) -> usize {
        self.emit(format!(
            "AXIS2_PLACEMENT_3D('',#{origin_id},#{axis_dir_id},#{ref_dir_id})"
        ))
    }

    fn style_assignment(&mut self, rgb: RgbColor, opacity: f64) -> usize {
        let key = color_key(rgb, opacity);
        if let Some(&eid) = self.style_cache.get(&key) {
            return eid;
        }
        let col = self.emit(format!(
            "COLOUR_RGB('',{},{},{})",
            fmt_color(rgb[0]),
            fmt_color(rgb[1]),
            fmt_color(rgb[2])
        ));
        let fasc = self.emit(format!("FILL_AREA_STYLE_COLOUR('',#{col})"));
        let fas = self.emit(format!("FILL_AREA_STYLE('',(#{fasc}))"));
        let ssfa = self.emit(format!("SURFACE_STYLE_FILL_AREA(#{fas})"));
        let styles = if opacity < 1.0 {
            let transparency = self.emit(format!(
                "SURFACE_STYLE_TRANSPARENT({})",
                fmt_color(1.0 - opacity)
            ));
            let rendering = self.emit(format!(
                "SURFACE_STYLE_RENDERING_WITH_PROPERTIES(.NORMAL_SHADING.,#{col},(#{transparency}))"
            ));
            format!("#{ssfa},#{rendering}")
        } else {
            format!("#{ssfa}")
        };
        let sss = self.emit(format!("SURFACE_SIDE_STYLE('',({styles}))"));
        let ssu = self.emit(format!("SURFACE_STYLE_USAGE(.BOTH.,#{sss})"));
        let psa = self.emit(format!("PRESENTATION_STYLE_ASSIGNMENT((#{ssu}))"));
        self.style_cache.insert(key, psa);
        psa
    }

    fn create_product(&mut self, name: &str) -> (usize, usize) {
        let sname = step_str(name);
        let prod = self.emit(format!(
            "PRODUCT({sname},{sname},'',(#{}))",
            self.prod_ctx_id
        ));
        self.products.push(prod);
        let pdf = self.emit(format!("PRODUCT_DEFINITION_FORMATION('','',#{prod})"));
        let pd = self.emit(format!(
            "PRODUCT_DEFINITION('design','',#{pdf},#{})",
            self.pdc_id
        ));
        let pds = self.emit(format!("PRODUCT_DEFINITION_SHAPE('','',#{pd})"));
        (pd, pds)
    }

    fn create_assembly_node(&mut self, name: &str) -> (usize, usize) {
        let (pd, pds) = self.create_product(name);
        let sr = self.emit(format!(
            "SHAPE_REPRESENTATION({},(#{}),#{})",
            step_str(name),
            self.origin_ax_id,
            self.geom_ctx_id
        ));
        self.emit(format!("SHAPE_DEFINITION_REPRESENTATION(#{pds},#{sr})"));
        (pd, sr)
    }

    fn add_assembly_occurrence(
        &mut self,
        parent: (usize, usize),
        child: (usize, usize),
        transform: StepTransform2D,
        occ_id: &str,
        occ_name: &str,
    ) {
        let norm_rot = transform.rotation_deg.rem_euclid(360.0);
        let is_zero_rot = norm_rot < 1e-7 || (360.0 - norm_rot) < 1e-7;
        let target_ax = if transform.x.abs() < 1e-9
            && transform.y.abs() < 1e-9
            && transform.z.abs() < 1e-9
            && is_zero_rot
        {
            self.origin_ax_id
        } else {
            let (sin_a, cos_a) = transform.rotation_deg.to_radians().sin_cos();
            let ref_dir = self.direction(cos_a, sin_a, 0.0);
            let pt = self.point(transform.x, transform.y, transform.z);
            self.axis2(pt, self.dir_z_pos_id, ref_dir)
        };
        let xform = self.emit(format!(
            "ITEM_DEFINED_TRANSFORMATION('',$,#{},#{target_ax})",
            self.origin_ax_id
        ));
        let rr = self.emit(format!(
            "(REPRESENTATION_RELATIONSHIP('','',#{},#{})\
             REPRESENTATION_RELATIONSHIP_WITH_TRANSFORMATION(#{xform})\
             SHAPE_REPRESENTATION_RELATIONSHIP())",
            child.1, parent.1
        ));
        let nauo = self.emit(format!(
            "NEXT_ASSEMBLY_USAGE_OCCURRENCE({},{},'',#{},#{},$)",
            step_str(occ_id),
            step_str(occ_name),
            parent.0,
            child.0
        ));
        let pds_nauo = self.emit(format!("PRODUCT_DEFINITION_SHAPE('','',#{nauo})"));
        self.emit(format!(
            "CONTEXT_DEPENDENT_SHAPE_REPRESENTATION(#{rr},#{pds_nauo})"
        ));
    }

    fn emit_ring_side_faces(
        &mut self,
        ring: &StepRing,
        z0: f64,
        z1: f64,
        side_faces: &mut Vec<usize>,
    ) -> (usize, usize) {
        let n = ring.points.len();
        let mut vb = Vec::with_capacity(n);
        let mut vt = Vec::with_capacity(n);
        for &[x, y] in &ring.points {
            let pb = self.point(x, y, z0);
            let pt = self.point(x, y, z1);
            vb.push(self.emit(format!("VERTEX_POINT('',#{pb})")));
            vt.push(self.emit(format!("VERTEX_POINT('',#{pt})")));
        }

        let mut ev = Vec::with_capacity(n);
        for (i, &[x, y]) in ring.points.iter().enumerate() {
            let pb = self.point(x, y, z0);
            let vec_id = self.emit(format!("VECTOR('',#{},1.)", self.dir_z_pos_id));
            let line = self.emit(format!("LINE('',#{pb},#{vec_id})"));
            ev.push(self.emit(format!("EDGE_CURVE('',#{},#{},#{line},.T.)", vb[i], vt[i])));
        }

        let mut eb = Vec::with_capacity(n);
        let mut et = Vec::with_capacity(n);
        for i in 0..n {
            let j = (i + 1) % n;
            let (ec_b, ec_t, surf, same_sense) =
                self.emit_ring_edge(ring, i, j, (vb[i], vb[j], vt[i], vt[j]), (z0, z1));
            eb.push(ec_b);
            et.push(ec_t);
            let oe_bot = self.emit(format!("ORIENTED_EDGE('',*,*,#{ec_b},.T.)"));
            let oe_right = self.emit(format!("ORIENTED_EDGE('',*,*,#{},.T.)", ev[j]));
            let oe_top = self.emit(format!("ORIENTED_EDGE('',*,*,#{ec_t},.F.)"));
            let oe_left = self.emit(format!("ORIENTED_EDGE('',*,*,#{},.F.)", ev[i]));
            let eloop = self.emit(format!(
                "EDGE_LOOP('',(#{oe_bot},#{oe_right},#{oe_top},#{oe_left}))"
            ));
            let fbound = self.emit(format!("FACE_OUTER_BOUND('',#{eloop},.T.)"));
            side_faces.push(self.emit(format!(
                "ADVANCED_FACE('',(#{fbound}),#{surf},{same_sense})"
            )));
        }

        let top_oes: Vec<usize> = et
            .iter()
            .map(|&ec_t| self.emit(format!("ORIENTED_EDGE('',*,*,#{ec_t},.T.)")))
            .collect();
        let top_loop = self.emit(format!("EDGE_LOOP('',({}))", join_refs(&top_oes)));

        let bot_oes: Vec<usize> = eb
            .iter()
            .rev()
            .map(|&ec_b| self.emit(format!("ORIENTED_EDGE('',*,*,#{ec_b},.F.)")))
            .collect();
        let bot_loop = self.emit(format!("EDGE_LOOP('',({}))", join_refs(&bot_oes)));
        (top_loop, bot_loop)
    }

    fn emit_ring_edge(
        &mut self,
        ring: &StepRing,
        i: usize,
        j: usize,
        verts: (usize, usize, usize, usize),
        zs: (f64, f64),
    ) -> (usize, usize, usize, &'static str) {
        let (vbi, vbj, vti, vtj) = verts;
        let (z0, z1) = zs;
        let p0 = ring.points[i];
        let p1 = ring.points[j];
        match ring.segs[i] {
            None => {
                let dx = p1[0] - p0[0];
                let dy = p1[1] - p0[1];
                let len = dx.hypot(dy);
                let (tx, ty) = if len > 1e-12 {
                    (dx / len, dy / len)
                } else {
                    (1.0, 0.0)
                };
                let tdir = self.direction(tx, ty, 0.0);
                let vec_id = self.emit(format!("VECTOR('',#{tdir},1.)"));
                let pb0 = self.point(p0[0], p0[1], z0);
                let pt0 = self.point(p0[0], p0[1], z1);
                let line_b = self.emit(format!("LINE('',#{pb0},#{vec_id})"));
                let line_t = self.emit(format!("LINE('',#{pt0},#{vec_id})"));
                let ec_b = self.emit(format!("EDGE_CURVE('',#{vbi},#{vbj},#{line_b},.T.)"));
                let ec_t = self.emit(format!("EDGE_CURVE('',#{vti},#{vtj},#{line_t},.T.)"));
                let ndir = self.direction(ty, -tx, 0.0);
                let pax = self.axis2(pb0, ndir, tdir);
                let surf = self.emit(format!("PLANE('',#{pax})"));
                (ec_b, ec_t, surf, ".T.")
            }
            Some(seg) => {
                let radius = 0.5 * (dist2d(p0, seg.center) + dist2d(p1, seg.center));
                let r_str = fmt_num(radius);
                let circ_axis = if seg.clockwise {
                    self.dir_z_neg_id
                } else {
                    self.dir_z_pos_id
                };
                let cb = self.point(seg.center[0], seg.center[1], z0);
                let ct = self.point(seg.center[0], seg.center[1], z1);
                let cax_b = self.axis2(cb, circ_axis, self.dir_x_pos_id);
                let cax_t = self.axis2(ct, circ_axis, self.dir_x_pos_id);
                let circ_b = self.emit(format!("CIRCLE('',#{cax_b},{r_str})"));
                let circ_t = self.emit(format!("CIRCLE('',#{cax_t},{r_str})"));
                let ec_b = self.emit(format!("EDGE_CURVE('',#{vbi},#{vbj},#{circ_b},.T.)"));
                let ec_t = self.emit(format!("EDGE_CURVE('',#{vti},#{vtj},#{circ_t},.T.)"));
                let cyl_ax = self.axis2(cb, self.dir_z_pos_id, self.dir_x_pos_id);
                let surf = self.emit(format!("CYLINDRICAL_SURFACE('',#{cyl_ax},{r_str})"));
                let same_sense = if seg.clockwise { ".F." } else { ".T." };
                (ec_b, ec_t, surf, same_sense)
            }
        }
    }

    fn emit_cap_face(&mut self, loops: &[usize], z: f64, dir_z: usize) -> usize {
        let bounds: Vec<usize> = loops
            .iter()
            .enumerate()
            .map(|(idx, &loop_id)| {
                let btype = if idx == 0 {
                    "FACE_OUTER_BOUND"
                } else {
                    "FACE_BOUND"
                };
                self.emit(format!("{btype}('',#{loop_id},.T.)"))
            })
            .collect();
        let pt = self.point(0.0, 0.0, z);
        let ax = self.axis2(pt, dir_z, self.dir_x_pos_id);
        let plane = self.emit(format!("PLANE('',#{ax})"));
        self.emit(format!(
            "ADVANCED_FACE('',({}),#{plane},.T.)",
            join_refs(&bounds)
        ))
    }

    fn emit_extruded_solid(
        &mut self,
        name: &str,
        outer: &StepRing,
        holes: &[StepRing],
        z0: f64,
        z1: f64,
    ) -> Result<usize, MicroStepError> {
        if z1 <= z0 + 1e-9 {
            return Err(MicroStepError::InvalidThickness { z0, z1 });
        }
        let mut side_faces = Vec::new();
        let mut top_loops = Vec::with_capacity(1 + holes.len());
        let mut bot_loops = Vec::with_capacity(1 + holes.len());

        for ring in std::iter::once(outer).chain(holes.iter()) {
            let (tl, bl) = self.emit_ring_side_faces(ring, z0, z1, &mut side_faces);
            top_loops.push(tl);
            bot_loops.push(bl);
        }

        let top_face = self.emit_cap_face(&top_loops, z1, self.dir_z_pos_id);
        let bot_face = self.emit_cap_face(&bot_loops, z0, self.dir_z_neg_id);
        side_faces.push(top_face);
        side_faces.push(bot_face);
        let shell = self.emit(format!("CLOSED_SHELL('',({}))", join_refs(&side_faces)));
        Ok(self.emit(format!("MANIFOLD_SOLID_BREP({},#{shell})", step_str(name))))
    }

    fn emit_leaf_part(
        &mut self,
        name: &str,
        color_rgb: RgbColor,
        opacity: f64,
        z0: f64,
        z1: f64,
        shapes: &[&StepShape2D],
    ) -> Result<Option<(usize, usize, usize)>, MicroStepError> {
        let mut solids = Vec::with_capacity(shapes.len());
        for (idx, shape) in shapes.iter().enumerate() {
            let Some((outer, holes)) = shape_to_rings(shape) else {
                continue;
            };
            let solid_name = if shapes.len() == 1 {
                name.to_owned()
            } else {
                format!("{name}_{idx}")
            };
            solids.push(self.emit_extruded_solid(&solid_name, &outer, &holes, z0, z1)?);
        }
        if solids.is_empty() {
            return Ok(None);
        }
        let (pd, pds) = self.create_product(name);
        let mut rep_items = Vec::with_capacity(1 + solids.len());
        rep_items.push(self.origin_ax_id);
        rep_items.extend_from_slice(&solids);
        let sr = self.emit(format!(
            "ADVANCED_BREP_SHAPE_REPRESENTATION({},({}),#{})",
            step_str(name),
            join_refs(&rep_items),
            self.geom_ctx_id
        ));
        self.emit(format!("SHAPE_DEFINITION_REPRESENTATION(#{pds},#{sr})"));

        let psa = self.style_assignment(color_rgb, opacity);
        let styled_items: Vec<usize> = solids
            .iter()
            .map(|&sid| self.emit(format!("STYLED_ITEM('color',(#{psa}),#{sid})")))
            .collect();
        self.emit(format!(
            "MECHANICAL_DESIGN_GEOMETRIC_PRESENTATION_REPRESENTATION('',({}),#{})",
            join_refs(&styled_items),
            self.geom_ctx_id
        ));
        Ok(Some((pd, sr, solids.len())))
    }

    fn finish(mut self, model_name: &str, author: &str) -> String {
        if !self.products.is_empty() {
            let prods = join_refs(&self.products);
            self.emit(format!(
                "PRODUCT_RELATED_PRODUCT_CATEGORY('part',$,({prods}))"
            ));
        }
        let schema_decl = match self.schema {
            StepSchema::Ap242 => {
                "AP242_MANAGED_MODEL_BASED_3D_ENGINEERING_MIM_LF { 1 0 10303 442 1 1 4 }"
            }
            StepSchema::Ap214 => "AUTOMOTIVE_DESIGN { 1 0 10303 214 1 1 1 1 }",
        };
        let timestamp = utc_iso8601_now();
        let mut out = String::with_capacity(self.lines.len() * 48 + 512);
        let _ = writeln!(out, "ISO-10303-21;");
        let _ = writeln!(out, "HEADER;");
        let _ = writeln!(
            out,
            "FILE_DESCRIPTION(('Micro-STEP 2.5D B-Rep Model'),'2;1');"
        );
        let _ = writeln!(
            out,
            "FILE_NAME({},'{timestamp}',({}),('Wavenumber'),'geometer.micro_step','geometer','');",
            step_str(model_name),
            step_str(author)
        );
        let _ = writeln!(out, "FILE_SCHEMA(('{schema_decl}'));");
        let _ = writeln!(out, "ENDSEC;");
        let _ = writeln!(out, "DATA;");
        for line in &self.lines {
            out.push_str(line);
            out.push('\n');
        }
        let _ = writeln!(out, "ENDSEC;");
        let _ = writeln!(out, "END-ISO-10303-21;");
        out
    }
}

struct AssemblyState {
    builder: StepBuilder,
    options: MicroStepBuildOptions,
    explicit_proto_cache: HashMap<String, (usize, usize)>,
    auto_proto_cache: HashMap<AutoGroupKey, (usize, usize)>,
    auto_groups: HashMap<AutoGroupKey, usize>,
    body_canon: Vec<Vec<PrescanEntry>>,
    prototype_count: usize,
    instance_count: usize,
    unique_solid_count: usize,
    total_solid_count: usize,
    occ_counter: usize,
}

impl AssemblyState {
    fn new(options: MicroStepBuildOptions) -> Self {
        Self {
            builder: StepBuilder::new(options.schema),
            options,
            explicit_proto_cache: HashMap::new(),
            auto_proto_cache: HashMap::new(),
            auto_groups: HashMap::new(),
            body_canon: Vec::new(),
            prototype_count: 0,
            instance_count: 0,
            unique_solid_count: 0,
            total_solid_count: 0,
            occ_counter: 0,
        }
    }

    fn prescan(&mut self, body: &StepBody) {
        let mut entries = Vec::new();
        if self.options.enable_instancing && !body.shapes.is_empty() {
            let ck = color_key(body.color_rgb, body.opacity);
            let zk = (quantize(body.z0_mm), quantize(body.z1_mm));
            entries.reserve(body.shapes.len());
            for shape in &body.shapes {
                if let Some((skey, cshape, xform)) = canonicalize_shape(shape) {
                    let full_key = (ck, zk, skey);
                    *self.auto_groups.entry(full_key.clone()).or_insert(0) += 1;
                    entries.push(Some((full_key, cshape, xform)));
                } else {
                    entries.push(None);
                }
            }
        }
        self.body_canon.push(entries);
        for child in &body.children {
            self.prescan(child);
        }
    }

    fn get_explicit_proto(
        &mut self,
        proto: &StepPrototype,
    ) -> Result<Option<(usize, usize)>, MicroStepError> {
        if let Some(&cached) = self.explicit_proto_cache.get(&proto.id) {
            return Ok(Some(cached));
        }
        let shape_refs: Vec<&StepShape2D> = proto.shapes.iter().collect();
        let Some((pd, sr, n_solids)) = self.builder.emit_leaf_part(
            &proto.name,
            proto.color_rgb,
            proto.opacity,
            proto.z0_mm,
            proto.z1_mm,
            &shape_refs,
        )?
        else {
            return Ok(None);
        };
        self.explicit_proto_cache.insert(proto.id.clone(), (pd, sr));
        self.prototype_count += 1;
        self.total_solid_count += n_solids;
        Ok(Some((pd, sr)))
    }

    fn partition_body_shapes<'a>(
        &self,
        body: &'a StepBody,
        slot: usize,
    ) -> (
        Vec<&'a StepShape2D>,
        Vec<(AutoGroupKey, StepShape2D, StepTransform2D)>,
    ) {
        let mut unique_shapes = Vec::new();
        let mut auto_occurrences = Vec::new();
        let entries = &self.body_canon[slot];
        if self.options.enable_instancing && !entries.is_empty() {
            for (idx, entry) in entries.iter().enumerate() {
                if let Some((fk, cshape, xf)) = entry
                    && self.auto_groups.get(fk).copied().unwrap_or(0)
                        >= self.options.min_instance_count
                {
                    auto_occurrences.push((fk.clone(), cshape.clone(), *xf));
                } else {
                    unique_shapes.push(&body.shapes[idx]);
                }
            }
        } else {
            unique_shapes.extend(body.shapes.iter());
        }
        (unique_shapes, auto_occurrences)
    }

    fn emit_body(
        &mut self,
        body: &StepBody,
        cursor: &mut usize,
    ) -> Result<Option<(usize, usize)>, MicroStepError> {
        let slot = *cursor;
        *cursor += 1;
        let (unique_shapes, auto_occurrences) = self.partition_body_shapes(body, slot);
        let has_assembly =
            !auto_occurrences.is_empty() || !body.instances.is_empty() || !body.children.is_empty();

        if !has_assembly {
            let Some((pd, sr, n_solids)) = self.builder.emit_leaf_part(
                &body.name,
                body.color_rgb,
                body.opacity,
                body.z0_mm,
                body.z1_mm,
                &unique_shapes,
            )?
            else {
                return Ok(None);
            };
            self.unique_solid_count += n_solids;
            self.total_solid_count += n_solids;
            return Ok(Some((pd, sr)));
        }

        let mut child_links: Vec<(usize, usize, StepTransform2D, String)> = Vec::new();
        if !unique_shapes.is_empty()
            && let Some((u_pd, u_sr, n_solids)) = self.builder.emit_leaf_part(
                &format!("{}_geometry", body.name),
                body.color_rgb,
                body.opacity,
                body.z0_mm,
                body.z1_mm,
                &unique_shapes,
            )?
        {
            self.unique_solid_count += n_solids;
            self.total_solid_count += n_solids;
            child_links.push((
                u_pd,
                u_sr,
                StepTransform2D::default(),
                format!("{}_geometry", body.name),
            ));
        }

        self.emit_auto_occurrences(body, auto_occurrences, &mut child_links)?;
        self.emit_explicit_instances(body, &mut child_links)?;
        for child in &body.children {
            if let Some((c_pd, c_sr)) = self.emit_body(child, cursor)? {
                child_links.push((c_pd, c_sr, StepTransform2D::default(), child.name.clone()));
            }
        }
        if child_links.is_empty() {
            return Ok(None);
        }
        let asm = self.builder.create_assembly_node(&body.name);
        for (c_pd, c_sr, xform, occ_name) in child_links {
            self.occ_counter += 1;
            let occ_id = self.occ_counter.to_string();
            self.builder
                .add_assembly_occurrence(asm, (c_pd, c_sr), xform, &occ_id, &occ_name);
        }
        Ok(Some(asm))
    }

    fn emit_auto_occurrences(
        &mut self,
        body: &StepBody,
        occurrences: Vec<(AutoGroupKey, StepShape2D, StepTransform2D)>,
        child_links: &mut Vec<(usize, usize, StepTransform2D, String)>,
    ) -> Result<(), MicroStepError> {
        for (full_key, cshape, xform) in occurrences {
            let proto_pair = if let Some(&pair) = self.auto_proto_cache.get(&full_key) {
                pair
            } else {
                let proto_name = format!("{}_proto_{}", body.name, self.prototype_count + 1);
                let Some((p_pd, p_sr, n_solids)) = self.builder.emit_leaf_part(
                    &proto_name,
                    body.color_rgb,
                    body.opacity,
                    body.z0_mm,
                    body.z1_mm,
                    &[&cshape],
                )?
                else {
                    continue;
                };
                self.auto_proto_cache.insert(full_key, (p_pd, p_sr));
                self.prototype_count += 1;
                self.total_solid_count += n_solids;
                (p_pd, p_sr)
            };
            self.instance_count += 1;
            child_links.push((
                proto_pair.0,
                proto_pair.1,
                xform,
                format!("{}_inst_{}", body.name, self.instance_count),
            ));
        }
        Ok(())
    }

    fn emit_explicit_instances(
        &mut self,
        body: &StepBody,
        child_links: &mut Vec<(usize, usize, StepTransform2D, String)>,
    ) -> Result<(), MicroStepError> {
        for inst in &body.instances {
            let Some(proto_pair) = self.get_explicit_proto(&inst.prototype)? else {
                continue;
            };
            self.instance_count += 1;
            let occ_label = if inst.name.is_empty() {
                format!("{}_{}", inst.prototype.name, self.instance_count)
            } else {
                inst.name.clone()
            };
            child_links.push((proto_pair.0, proto_pair.1, inst.transform, occ_label));
        }
        Ok(())
    }
}

/// Build a complete ISO 10303-21 STEP string and summary statistics.
///
/// # Errors
///
/// Returns an error if any extruded body has non-positive Z thickness (`z1 <= z0`).
pub fn build_micro_step(
    model_name: &str,
    bodies: &[StepBody],
    options: MicroStepBuildOptions,
) -> Result<(String, MicroStepStats), MicroStepError> {
    let mut state = AssemblyState::new(options);
    for body in bodies {
        state.prescan(body);
    }

    let mut cursor = 0usize;
    let mut emitted_roots: Vec<(usize, usize, String)> = Vec::new();
    for body in bodies {
        if let Some((pd, sr)) = state.emit_body(body, &mut cursor)? {
            emitted_roots.push((pd, sr, body.name.clone()));
        }
    }

    if emitted_roots.len() > 1 || (emitted_roots.len() == 1 && emitted_roots[0].2 != model_name) {
        let root = state.builder.create_assembly_node(model_name);
        for (c_pd, c_sr, bname) in emitted_roots {
            state.occ_counter += 1;
            let occ_id = state.occ_counter.to_string();
            state.builder.add_assembly_occurrence(
                root,
                (c_pd, c_sr),
                StepTransform2D::default(),
                &occ_id,
                &bname,
            );
        }
    }

    let entity_count =
        state.builder.entity_count() + usize::from(!state.builder.products.is_empty());
    let text = state.builder.finish(model_name, "geometer");
    let stats = MicroStepStats {
        schema: options.schema,
        entity_count,
        solid_count: state.total_solid_count,
        prototype_count: state.prototype_count,
        instance_count: state.instance_count,
        unique_solid_count: state.unique_solid_count,
        byte_length: text.len(),
    };
    Ok((text, stats))
}

/// Write an ISO 10303-21 STEP file to `output_path` and return summary statistics.
///
/// # Errors
///
/// Returns an error on invalid extrusion bounds or filesystem I/O failure.
pub fn write_micro_step(
    output_path: &Path,
    model_name: &str,
    bodies: &[StepBody],
    options: MicroStepBuildOptions,
) -> Result<MicroStepStats, MicroStepError> {
    let (text, stats) = build_micro_step(model_name, bodies, options)?;
    if let Some(parent) = output_path.parent()
        && !parent.as_os_str().is_empty()
    {
        fs::create_dir_all(parent).map_err(|source| MicroStepError::Io {
            path: parent.to_path_buf(),
            source,
        })?;
    }
    fs::write(output_path, text.as_bytes()).map_err(|source| MicroStepError::Io {
        path: output_path.to_path_buf(),
        source,
    })?;
    Ok(stats)
}
