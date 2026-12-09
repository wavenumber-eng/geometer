//! Native `step-assembly` and `glb-assembly` command helpers for Geometer.
//!
//! These helpers spawn the Geometer CLI synchronously via [`std::process::Command`].
//! Callers inside an async runtime should offload them with `spawn_blocking` if needed.

use std::fs;
use std::path::{Path, PathBuf};
use std::process::Command;

use serde::{Deserialize, Serialize};

use crate::GeometerClientError;

/// Structured diagnostic emitted on stderr when an optional/required model definition is unreadable.
#[derive(Clone, Debug, PartialEq, Eq, Deserialize, Serialize)]
pub struct AssemblyDiagnostic {
    pub code: String,
    pub definition: String,
    pub reason: String,
}

/// Outcome of a successful `step-assembly` or `glb-assembly` invocation.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct AssemblyOutput {
    pub output_path: PathBuf,
    pub diagnostics: Vec<AssemblyDiagnostic>,
}

fn parse_diagnostics(stderr: &str) -> (Vec<AssemblyDiagnostic>, Vec<String>) {
    let mut diagnostics = Vec::new();
    let mut other_lines = Vec::new();
    for raw_line in stderr.lines() {
        let line = raw_line.trim();
        if line.is_empty() {
            continue;
        }
        if line.starts_with('{')
            && line.ends_with('}')
            && let Ok(diag) = serde_json::from_str::<AssemblyDiagnostic>(line)
        {
            diagnostics.push(diag);
            continue;
        }
        other_lines.push(line.to_owned());
    }
    (diagnostics, other_lines)
}

fn format_failure_detail(
    diagnostics: &[AssemblyDiagnostic],
    other_lines: &[String],
    stderr: &str,
    stdout: &str,
) -> String {
    let mut parts: Vec<String> = other_lines.to_vec();
    for diag in diagnostics {
        parts.push(format!(
            "{}: {} ({})",
            diag.code, diag.definition, diag.reason
        ));
    }
    if !parts.is_empty() {
        return parts.join("; ");
    }
    let trimmed = stderr.trim();
    if !trimmed.is_empty() {
        return trimmed.to_owned();
    }
    stdout.trim().to_owned()
}

fn run_assembly_command(
    executable: &Path,
    subcommand: &str,
    manifest: &Path,
    output: &Path,
) -> Result<AssemblyOutput, GeometerClientError> {
    if let Some(parent) = output.parent()
        && !parent.as_os_str().is_empty()
    {
        fs::create_dir_all(parent).map_err(|err| {
            GeometerClientError::Process(format!(
                "failed creating output directory {}: {err}",
                parent.display()
            ))
        })?;
    }
    let completed = Command::new(executable)
        .arg(subcommand)
        .arg(manifest)
        .arg(output)
        .output()
        .map_err(|err| {
            GeometerClientError::Process(format!(
                "failed launching {} {subcommand}: {err}",
                executable.display()
            ))
        })?;
    let stderr = String::from_utf8_lossy(&completed.stderr);
    let stdout = String::from_utf8_lossy(&completed.stdout);
    let (diagnostics, other_lines) = parse_diagnostics(&stderr);
    if !completed.status.success() {
        let detail = format_failure_detail(&diagnostics, &other_lines, &stderr, &stdout);
        let code = completed
            .status
            .code()
            .map_or_else(|| "signal".to_owned(), |c| c.to_string());
        return Err(GeometerClientError::Process(format!(
            "geometer {subcommand} failed (exit {code}): {detail}"
        )));
    }
    Ok(AssemblyOutput {
        output_path: output.to_path_buf(),
        diagnostics,
    })
}

/// Execute `geometer step-assembly <manifest> <output>` synchronously.
///
/// # Errors
///
/// Returns [`GeometerClientError::Process`] if the output directory cannot be created,
/// the Geometer binary cannot be launched, or `step-assembly` exits with a non-zero status.
pub fn run_step_assembly(
    executable: &Path,
    manifest: &Path,
    output: &Path,
) -> Result<AssemblyOutput, GeometerClientError> {
    run_assembly_command(executable, "step-assembly", manifest, output)
}

/// Execute `geometer glb-assembly <manifest> <output>` synchronously.
///
/// # Errors
///
/// Returns [`GeometerClientError::Process`] if the output directory cannot be created,
/// the Geometer binary cannot be launched, or `glb-assembly` exits with a non-zero status.
pub fn run_glb_assembly(
    executable: &Path,
    manifest: &Path,
    output: &Path,
) -> Result<AssemblyOutput, GeometerClientError> {
    run_assembly_command(executable, "glb-assembly", manifest, output)
}
