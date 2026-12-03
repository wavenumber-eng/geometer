/*
 * Self-contained offline 2D interactive labs for Geometer's core algorithms:
 *   4. Polyline Chaining, Circular Arc Recovery & Cubic Bézier Fitting (illustration_curves.cpp)
 *   5. Planar Arrangements, Offsetting, Boolean Solving & Triangulation (planar_*.cpp)
 *
 * Zero external dependencies. Runs purely on Canvas 2D for rock-solid offline & headless rendering.
 */
(() => {
  "use strict";

  const DEG = Math.PI / 180;
  function clamp(v, lo = 0, hi = 1) {
    return Math.min(hi, Math.max(lo, v));
  }
  // ---------- Interactive 2D Curve-Fitting Lab (Chapter 4: illustration_curves.cpp) ----------
  function initCurveLab(root) {
    const canvas = root.querySelector("canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const statsEl = root.querySelector('[data-role="stats"]');

    const state = {
      mode: "curves",
      shape: "switch",
      tolUm: 5,
      showVerts: true,
      showConstruction: true,
      breakGuard: false,
    };

    const shapes = {
      switch() {
        // Tactile switch top: 5.5 mm body + 0.25 mm corner fillets + central 1.75 mm push button
        const chains = [];
        const half = 2.75;
        const r = 0.25;
        const inner = half - r;
        const pts = [];
        const corners = [
          [inner, inner, 0, Math.PI * 0.5],
          [-inner, inner, Math.PI * 0.5, Math.PI],
          [-inner, -inner, Math.PI, Math.PI * 1.5],
          [inner, -inner, Math.PI * 1.5, Math.PI * 2],
        ];
        for (const [cx, cy, a0, a1] of corners) {
          const steps = 6;
          for (let i = 0; i <= steps; i += 1) {
            const a = a0 + ((a1 - a0) * i) / steps;
            pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
          }
        }
        pts.push(pts[0]);
        chains.push(pts);
        // Central push button (24 chords)
        const btn = [];
        for (let i = 0; i <= 24; i += 1) {
          const a = (Math.PI * 2 * i) / 24;
          btn.push([1.6 * Math.cos(a), 1.6 * Math.sin(a)]);
        }
        chains.push(btn);
        return chains;
      },
      ellipse() {
        const pts = [];
        const n = 64;
        for (let i = 0; i <= n; i += 1) {
          const t = (Math.PI * 2 * i) / n;
          pts.push([4.2 * Math.cos(t), 1.35 * Math.sin(t)]);
        }
        return [pts];
      },
      cylinder() {
        const pts = [];
        const n = 24;
        for (let i = 0; i <= n; i += 1) {
          const a = (Math.PI * 2 * i) / n;
          pts.push([3.6 * Math.cos(a), 3.6 * Math.sin(a)]);
        }
        return [pts];
      },
      dodecagon() {
        const pts = [];
        const n = 12;
        for (let i = 0; i <= n; i += 1) {
          const a = (Math.PI * 2 * i) / n;
          pts.push([3.6 * Math.cos(a), 3.6 * Math.sin(a)]);
        }
        return [pts];
      },
      scurve() {
        const pts = [];
        const r = 1.9;
        const steps = 16;
        for (let i = 0; i <= steps; i += 1) {
          const a = Math.PI - (Math.PI * i) / steps;
          pts.push([-r + r * Math.cos(a), r * Math.sin(a)]);
        }
        for (let i = 1; i <= steps; i += 1) {
          const a = Math.PI + (Math.PI * i) / steps;
          pts.push([r + r * Math.cos(a), r * Math.sin(a)]);
        }
        return [pts];
      },
    };

    function ptSegDist(p, a, b) {
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const l2 = dx * dx + dy * dy;
      if (l2 <= 1e-24) return Math.hypot(p[0] - a[0], p[1] - a[1]);
      const t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2, 0, 1);
      return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
    }

    function directedSweep(a0, a1, cw) {
      let d = cw ? a0 - a1 : a1 - a0;
      const tau = Math.PI * 2;
      d = ((d % tau) + tau) % tau;
      return d;
    }

    // Faithful 1-DOF endpoint-constrained LS + 3-iter Gauss-Newton arc test matching illustration_curves.cpp
    function testArcSpan(pts, start, end, tolMm, ignoreBulgeGuard) {
      const n = end - start + 1;
      if (n < 4) return { status: "reject" };
      const a = pts[start];
      const b = pts[end];
      const vx = b[0] - a[0];
      const vy = b[1] - a[1];
      const chord = Math.hypot(vx, vy);
      if (chord <= 2e-6) return { status: "reject" };

      const segLens = [];
      let totalLen = 0;
      let turnSign = 0;
      for (let k = 0; k + 1 < n; k += 1) {
        const p0 = pts[start + k];
        const p1 = pts[start + k + 1];
        const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
        if (len <= 1e-6) return { status: "reject" };
        segLens.push(len);
        totalLen += len;
        if (k > 0) {
          const pm = pts[start + k - 1];
          const v1x = p0[0] - pm[0];
          const v1y = p0[1] - pm[1];
          const v2x = p1[0] - p0[0];
          const v2y = p1[1] - p0[1];
          const l1 = segLens[k - 1];
          const cross = v1x * v2y - v1y * v2x;
          const eps = 1e-9 * l1 * len;
          if (cross > eps) {
            if (turnSign < 0) return { status: "reject" };
            turnSign = 1;
          } else if (cross < -eps) {
            if (turnSign > 0) return { status: "reject" };
            turnSign = -1;
          }
          const cosA = clamp((v1x * v2x + v1y * v2y) / (l1 * len), -1, 1);
          if (Math.acos(cosA) > 35 * DEG) return { status: "reject" };
        }
      }
      if (turnSign === 0) return { status: "shallow" };

      const h0 = 0.5 * chord;
      const mx = 0.5 * (a[0] + b[0]);
      const my = 0.5 * (a[1] + b[1]);
      const ux = vx / chord;
      const uy = vy / chord;
      const nx = -uy;
      const ny = ux;
      const lx = [];
      const ly = [];
      const wts = [];
      let sumWqy = 0;
      let sumWqq = 0;
      for (let k = 1; k + 1 < n; k += 1) {
        const dx = pts[start + k][0] - mx;
        const dy = pts[start + k][1] - my;
        const xk = dx * ux + dy * uy;
        const yk = dx * nx + dy * ny;
        const wk = 0.5 * (segLens[k - 1] + segLens[k]);
        const qk = xk * xk + yk * yk - h0 * h0;
        lx.push(xk);
        ly.push(yk);
        wts.push(wk);
        sumWqy += wk * qk * yk;
        sumWqq += wk * qk * qk;
      }
      if (sumWqq <= 1e-24) return { status: "reject" };
      const beta = sumWqy / sumWqq;
      if (Math.abs(beta) < 0.5 / 500) return { status: "shallow" };
      let t = 0.5 / beta;
      for (let iter = 0; iter < 3; iter += 1) {
        const r = Math.hypot(h0, t);
        let sumEg = 0;
        let sumGg = 0;
        for (let i = 0; i < lx.length; i += 1) {
          const dy = ly[i] - t;
          const rk = Math.hypot(lx[i], dy);
          if (rk <= 1e-12) break;
          const ek = rk - r;
          const gk = -dy / rk - t / r;
          sumEg += wts[i] * ek * gk;
          sumGg += wts[i] * gk * gk;
        }
        if (sumGg <= 1e-24) break;
        const dt = clamp(-sumEg / sumGg, -Math.max(0.5 * r, h0), Math.max(0.5 * r, h0));
        t += dt;
      }
      const radius = Math.hypot(h0, t);
      if (!Number.isFinite(radius) || radius < 0.01 || radius <= chord * 0.501) {
        return { status: "reject" };
      }
      if (radius > 500) return { status: "shallow" };
      const cw = t < 0;
      if ((cw && turnSign > 0) || (!cw && turnSign < 0)) return { status: "reject" };
      const rcx = mx + t * nx;
      const rcy = my + t * ny;
      const startAng = Math.atan2(a[1] - rcy, a[0] - rcx);
      const endAng = Math.atan2(b[1] - rcy, b[0] - rcx);
      const sweep = directedSweep(startAng, endAng, cw);
      if (sweep > 150 * DEG) return { status: "reject" };
      const tol = Math.min(tolMm, radius * 0.02);
      const totalSagitta = radius - Math.abs(t);
      const shallow = sweep < 15 * DEG || totalSagitta <= 2 * tol;

      const sortedLens = [...segLens].sort((x, y) => x - y);
      const medianLen = sortedLens[Math.floor(sortedLens.length / 2)];
      const maxSegLen = 2 * radius * Math.sin(14.75 * DEG);
      const maxBulge = Math.max(tol, Math.min(0.05, 0.01 * radius));
      let prevProg = 0;
      for (let k = 0; k + 1 < n; k += 1) {
        const p0 = pts[start + k];
        const p1 = pts[start + k + 1];
        const sl = segLens[k];
        if (!ignoreBulgeGuard) {
          if (!shallow && (sl > 0.45 * totalLen || sl > 4 * medianLen)) return { status: "reject" };
          if (sl > maxSegLen) return { status: "reject" };
          const sx = p1[0] - p0[0];
          const sy = p1[1] - p0[1];
          const uStar = clamp(((rcx - p0[0]) * sx + (rcy - p0[1]) * sy) / Math.max(sx * sx + sy * sy, 1e-24), 0, 1);
          const rMin = Math.hypot(p0[0] + uStar * sx - rcx, p0[1] + uStar * sy - rcy);
          const bulge = Math.abs(radius - rMin);
          if (bulge > maxBulge) return { status: "reject" };
          if (!shallow && bulge > 0.25 * totalSagitta) return { status: "reject" };
        }
        if (k + 1 < n - 1) {
          if (Math.abs(Math.hypot(p1[0] - rcx, p1[1] - rcy) - radius) > tol) {
            return { status: "reject" };
          }
          const prog = directedSweep(startAng, Math.atan2(p1[1] - rcy, p1[0] - rcx), cw);
          if (prog <= prevProg || prog >= sweep) return { status: "reject" };
          prevProg = prog;
        }
      }
      if (shallow) return { status: "shallow" };
      return {
        status: "ok",
        arc: { cx: rcx, cy: rcy, r: radius, startAng, endAng, sweep, cw, a, b },
      };
    }

    function evalCubic(p0, c1, c2, p3, u) {
      const t = 1 - u;
      return [
        t * t * t * p0[0] + 3 * t * t * u * c1[0] + 3 * t * u * u * c2[0] + u * u * u * p3[0],
        t * t * t * p0[1] + 3 * t * t * u * c1[1] + 3 * t * u * u * c2[1] + u * u * u * p3[1],
      ];
    }

    function fitCubicRec(pts, s, e, t1, t2, tol, depth, out) {
      const n = e - s + 1;
      if (n < 4) return false;
      const p0 = pts[s];
      const p3 = pts[e];
      const chord = Math.hypot(p3[0] - p0[0], p3[1] - p0[1]);
      if (chord <= 2e-6) return false;
      let maxSag = 0;
      for (let k = 1; k + 1 < n; k += 1) {
        maxSag = Math.max(maxSag, ptSegDist(pts[s + k], p0, p3));
      }
      if (maxSag <= 2 * tol) return false;
      const u = [0];
      let tot = 0;
      for (let k = 1; k < n; k += 1) {
        tot += Math.hypot(pts[s + k][0] - pts[s + k - 1][0], pts[s + k][1] - pts[s + k - 1][1]);
        u.push(tot);
      }
      for (let k = 1; k < n - 1; k += 1) u[k] /= tot;
      u[n - 1] = 1;
      let c00 = 0;
      let c01 = 0;
      let c11 = 0;
      let x0 = 0;
      let x1 = 0;
      for (let k = 0; k < n; k += 1) {
        const uk = u[k];
        const tk = 1 - uk;
        const b0 = tk * tk * tk;
        const b1 = 3 * tk * tk * uk;
        const b2 = 3 * tk * uk * uk;
        const b3 = uk * uk * uk;
        const a1x = t1[0] * b1;
        const a1y = t1[1] * b1;
        const a2x = t2[0] * b2;
        const a2y = t2[1] * b2;
        c00 += a1x * a1x + a1y * a1y;
        c01 += a1x * a2x + a1y * a2y;
        c11 += a2x * a2x + a2y * a2y;
        const rx = pts[s + k][0] - ((b0 + b1) * p0[0] + (b2 + b3) * p3[0]);
        const ry = pts[s + k][1] - ((b0 + b1) * p0[1] + (b2 + b3) * p3[1]);
        x0 += a1x * rx + a1y * ry;
        x1 += a2x * rx + a2y * ry;
      }
      const det = c00 * c11 - c01 * c01;
      let a1 = Math.abs(det) > 1e-18 ? (c11 * x0 - c01 * x1) / det : chord / 3;
      let a2 = Math.abs(det) > 1e-18 ? (c00 * x1 - c01 * x0) / det : chord / 3;
      if (!Number.isFinite(a1) || !Number.isFinite(a2) || a1 < 1e-6 * chord || a2 < 1e-6 * chord || a1 > 1.25 * chord || a2 > 1.25 * chord) {
        a1 = chord / 3;
        a2 = chord / 3;
      }
      const c1 = [p0[0] + a1 * t1[0], p0[1] + a1 * t1[1]];
      const c2 = [p3[0] + a2 * t2[0], p3[1] + a2 * t2[1]];
      let worstErr = 0;
      let split = s + Math.floor(n / 2);
      for (let k = 1; k + 1 < n; k += 1) {
        const bp = evalCubic(p0, c1, c2, p3, u[k]);
        const err = Math.hypot(bp[0] - pts[s + k][0], bp[1] - pts[s + k][1]);
        if (err > worstErr) {
          worstErr = err;
          split = s + k;
        }
      }
      if (worstErr <= tol) {
        const maxBulge = Math.min(0.05, Math.max(tol, 0.25 * maxSag));
        let ok = true;
        for (let k = 0; k + 1 < n; k += 1) {
          const bmid = evalCubic(p0, c1, c2, p3, 0.5 * (u[k] + u[k + 1]));
          if (ptSegDist(bmid, pts[s + k], pts[s + k + 1]) > maxBulge) {
            ok = false;
            break;
          }
        }
        if (ok) {
          out.push({ kind: "bezier", a: p0, c1, c2, b: p3 });
          return true;
        }
      }
      if (depth < 4 && e - s >= 6) {
        split = clamp(split, s + 3, e - 3);
        const l1 = Math.hypot(pts[split][0] - pts[split - 1][0], pts[split][1] - pts[split - 1][1]);
        const l2 = Math.hypot(pts[split + 1][0] - pts[split][0], pts[split + 1][1] - pts[split][1]);
        const tx = (pts[split][0] - pts[split - 1][0]) / l1 + (pts[split + 1][0] - pts[split][0]) / l2;
        const ty = (pts[split][1] - pts[split - 1][1]) / l1 + (pts[split + 1][1] - pts[split][1]) / l2;
        const tl = Math.hypot(tx, ty);
        if (tl > 1e-9) {
          const tm = [tx / tl, ty / tl];
          const saved = out.length;
          if (
            fitCubicRec(pts, s, split, t1, [-tm[0], -tm[1]], tol, depth + 1, out) &&
            fitCubicRec(pts, split, e, tm, t2, tol, depth + 1, out)
          ) {
            return true;
          }
          out.length = saved;
        }
      }
      return false;
    }

    function fitChain(pts, mode, tolMm, breakGuard) {
      const out = [];
      const last = pts.length - 1;
      if (mode === "lines") {
        for (let i = 0; i < last; i += 1) out.push({ kind: "line", a: pts[i], b: pts[i + 1] });
        return out;
      }
      const isClosed = last >= 3 && Math.hypot(pts[0][0] - pts[last][0], pts[0][1] - pts[last][1]) < 1e-6;
      const tryBalanced = (s, e) => {
        const span = e - s;
        if (span >= 6) {
          const m = s + Math.floor(span / 2);
          const h1 = testArcSpan(pts, s, m, tolMm, breakGuard);
          const h2 = h1.status === "ok" ? testArcSpan(pts, m, e, tolMm, breakGuard) : { status: "reject" };
          if (h1.status === "ok" && h2.status === "ok" && Math.abs(h1.arc.r - h2.arc.r) <= Math.max(0.02 * h1.arc.r, 2 * tolMm)) {
            out.push({ kind: "arc", ...h1.arc }, { kind: "arc", ...h2.arc });
            return true;
          }
        }
        if (span >= 9) {
          const t1 = s + Math.floor(span / 3);
          const t2 = s + Math.floor((2 * span) / 3);
          const p1 = testArcSpan(pts, s, t1, tolMm, breakGuard);
          const p2 = p1.status === "ok" ? testArcSpan(pts, t1, t2, tolMm, breakGuard) : { status: "reject" };
          const p3 = p2.status === "ok" ? testArcSpan(pts, t2, e, tolMm, breakGuard) : { status: "reject" };
          if (
            p1.status === "ok" &&
            p2.status === "ok" &&
            p3.status === "ok" &&
            Math.abs(p1.arc.r - p2.arc.r) <= Math.max(0.02 * p1.arc.r, 2 * tolMm)
          ) {
            out.push({ kind: "arc", ...p1.arc }, { kind: "arc", ...p2.arc }, { kind: "arc", ...p3.arc });
            return true;
          }
        }
        return false;
      };

      if (isClosed && tryBalanced(0, last)) return out;

      // For curves mode on closed eccentric ellipses, split into 2 matched G1 halves.
      if (mode === "curves" && isClosed && !breakGuard) {
        let smoothClosed = true;
        for (let k = 1; k < last; k += 1) {
          const l1 = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
          const l2 = Math.hypot(pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1]);
          const dot = ((pts[k][0] - pts[k - 1][0]) * (pts[k + 1][0] - pts[k][0]) + (pts[k][1] - pts[k - 1][1]) * (pts[k + 1][1] - pts[k][1])) / (l1 * l2);
          if (Math.acos(clamp(dot, -1, 1)) > 30 * DEG || l1 > 4 * l2 || l2 > 4 * l1) {
            smoothClosed = false;
            break;
          }
        }
        if (smoothClosed && last >= 6) {
          const mid = Math.floor(last / 2);
          const tangAt = (idx) => {
            const prev = idx === 0 ? last - 1 : idx - 1;
            const next = idx === last ? 1 : idx + 1;
            const tx = pts[next][0] - pts[prev][0];
            const ty = pts[next][1] - pts[prev][1];
            const tl = Math.hypot(tx, ty);
            return [tx / tl, ty / tl];
          };
          const ts = tangAt(0);
          const tm = tangAt(mid);
          const saved = out.length;
          if (
            fitCubicRec(pts, 0, mid, ts, [-tm[0], -tm[1]], tolMm, 0, out) &&
            fitCubicRec(pts, mid, last, tm, [-ts[0], -ts[1]], tolMm, 0, out)
          ) {
            return out;
          }
          out.length = saved;
        }
      }

      let i = 0;
      while (i < last) {
        let best = null;
        let misses = 0;
        for (let e = i + 3; e <= last; e += 1) {
          if (Math.hypot(pts[e][0] - pts[i][0], pts[e][1] - pts[i][1]) < 1e-6) break;
          const res = testArcSpan(pts, i, e, tolMm, breakGuard);
          if (res.status === "ok") {
            best = { end: e, arc: res.arc };
            misses = 0;
          } else if (res.status === "shallow") {
            if (best && ++misses >= 2) break;
          } else if (best) {
            if (++misses >= 2) break;
          } else if (e >= i + 4) {
            break;
          }
        }
        if (best) {
          out.push({ kind: "arc", ...best.arc });
          i = best.end;
        } else {
          out.push({ kind: "line", a: pts[i], b: pts[i + 1] });
          i += 1;
        }
      }
      return out;
    }

    function syncButtons() {
      root.querySelectorAll('[data-ctrl="mode"]').forEach((btn) => {
        btn.classList.toggle("is-active", btn.dataset.value === state.mode);
      });
      const tolOut = root.querySelector('[data-readout="tol"]');
      if (tolOut) tolOut.textContent = `${state.tolUm} µm`;
    }

    root.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-ctrl]");
      if (!btn) return;
      if (btn.dataset.ctrl === "mode") {
        state.mode = btn.dataset.value;
        syncButtons();
        render();
      }
    });
    root.addEventListener("input", (e) => {
      const el = e.target.closest("[data-ctrl]");
      if (!el) return;
      if (el.dataset.ctrl === "shape") state.shape = el.value;
      else if (el.dataset.ctrl === "tol") state.tolUm = parseFloat(el.value);
      else if (el.dataset.ctrl === "verts") state.showVerts = el.checked;
      else if (el.dataset.ctrl === "construct") state.showConstruction = el.checked;
      else if (el.dataset.ctrl === "break-guard") state.breakGuard = el.checked;
      syncButtons();
      render();
    });

    function render() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(320, Math.round(rect.width || 720));
      const height = Math.max(260, Math.round(rect.height || 380));
      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#0b1116";
      ctx.fillRect(0, 0, width, height);

      const chains = shapes[state.shape]();
      const rawSegs = [];
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      for (const ch of chains) {
        for (let i = 0; i < ch.length; i += 1) {
          minX = Math.min(minX, ch[i][0]);
          maxX = Math.max(maxX, ch[i][0]);
          minY = Math.min(minY, ch[i][1]);
          maxY = Math.max(maxY, ch[i][1]);
          if (i + 1 < ch.length) rawSegs.push([ch[i], ch[i + 1]]);
        }
      }
      const scale = Math.min((width - 96) / Math.max(maxX - minX, 1e-3), (height - 76) / Math.max(maxY - minY, 1e-3));
      const cx = (minX + maxX) * 0.5;
      const cy = (minY + maxY) * 0.5;
      const toScreen = (p) => [width * 0.5 + (p[0] - cx) * scale, height * 0.5 - (p[1] - cy) * scale];

      // Raw polyline halo underneath
      ctx.strokeStyle = "rgba(224, 123, 138, 0.28)";
      ctx.lineWidth = 5;
      ctx.lineCap = "round";
      ctx.beginPath();
      for (const [a, b] of rawSegs) {
        const sa = toScreen(a);
        const sb = toScreen(b);
        ctx.moveTo(sa[0], sa[1]);
        ctx.lineTo(sb[0], sb[1]);
      }
      ctx.stroke();

      const tolMm = state.tolUm / 1000;
      const allPrims = [];
      for (const ch of chains) allPrims.push(...fitChain(ch, state.mode, tolMm, state.breakGuard));

      let arcCount = 0;
      let bezCount = 0;
      let lineCount = 0;
      let maxErrMm = 0;

      for (const prim of allPrims) {
        if (prim.kind === "line") {
          lineCount += 1;
          const sa = toScreen(prim.a);
          const sb = toScreen(prim.b);
          ctx.strokeStyle = "#d9e3ec";
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(sa[0], sa[1]);
          ctx.lineTo(sb[0], sb[1]);
          ctx.stroke();
        } else if (prim.kind === "arc") {
          arcCount += 1;
          for (let k = 0; k <= 24; k += 1) {
            const ang = prim.startAng + (prim.cw ? -1 : 1) * prim.sweep * (k / 24);
            const pt = [prim.cx + prim.r * Math.cos(ang), prim.cy + prim.r * Math.sin(ang)];
            let d = Infinity;
            for (const [ra, rb] of rawSegs) d = Math.min(d, ptSegDist(pt, ra, rb));
            if (d > maxErrMm) maxErrMm = d;
          }
          if (state.showConstruction && prim.r < 20) {
            const sc = toScreen([prim.cx, prim.cy]);
            const sa = toScreen(prim.a);
            const sb = toScreen(prim.b);
            ctx.save();
            ctx.setLineDash([4, 4]);
            ctx.strokeStyle = "rgba(51, 182, 247, 0.35)";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(sc[0], sc[1]);
            ctx.lineTo(sa[0], sa[1]);
            ctx.moveTo(sc[0], sc[1]);
            ctx.lineTo(sb[0], sb[1]);
            ctx.stroke();
            ctx.fillStyle = "#33b6f7";
            ctx.beginPath();
            ctx.arc(sc[0], sc[1], 3, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          const sc = toScreen([prim.cx, prim.cy]);
          ctx.strokeStyle = state.breakGuard && maxErrMm > 0.06 ? "#e07b8a" : "#33b6f7";
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.arc(sc[0], sc[1], prim.r * scale, -prim.startAng, -prim.endAng, !prim.cw);
          ctx.stroke();
        } else if (prim.kind === "bezier") {
          bezCount += 1;
          for (let k = 0; k <= 24; k += 1) {
            const pt = evalCubic(prim.a, prim.c1, prim.c2, prim.b, k / 24);
            let d = Infinity;
            for (const [ra, rb] of rawSegs) d = Math.min(d, ptSegDist(pt, ra, rb));
            if (d > maxErrMm) maxErrMm = d;
          }
          const sa = toScreen(prim.a);
          const sc1 = toScreen(prim.c1);
          const sc2 = toScreen(prim.c2);
          const sb = toScreen(prim.b);
          if (state.showConstruction) {
            ctx.save();
            ctx.setLineDash([3, 3]);
            ctx.strokeStyle = "rgba(192, 132, 252, 0.5)";
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(sa[0], sa[1]);
            ctx.lineTo(sc1[0], sc1[1]);
            ctx.moveTo(sb[0], sb[1]);
            ctx.lineTo(sc2[0], sc2[1]);
            ctx.stroke();
            ctx.fillStyle = "#c084fc";
            ctx.fillRect(sc1[0] - 3, sc1[1] - 3, 6, 6);
            ctx.fillRect(sc2[0] - 3, sc2[1] - 3, 6, 6);
            ctx.restore();
          }
          ctx.strokeStyle = "#c084fc";
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(sa[0], sa[1]);
          ctx.bezierCurveTo(sc1[0], sc1[1], sc2[0], sc2[1], sb[0], sb[1]);
          ctx.stroke();
        }
      }

      if (state.showVerts) {
        ctx.fillStyle = "#e2b866";
        for (const ch of chains) {
          for (const p of ch) {
            const sp = toScreen(p);
            ctx.beginPath();
            ctx.arc(sp[0], sp[1], 2.4, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      if (statsEl) {
        const ratio = (rawSegs.length / Math.max(allPrims.length, 1)).toFixed(2);
        statsEl.textContent =
          `Raw chords: ${rawSegs.length} -> Fitted: ${allPrims.length} (${ratio}x)  ·  ` +
          `Lines: ${lineCount}  ·  Arcs: ${arcCount}  ·  Beziers: ${bezCount}  ·  ` +
          `Max deviation: ${(maxErrMm * 1000).toFixed(1)} um`;
      }
    }

    syncButtons();
    render();
    window.addEventListener("resize", render);
  }

  // ---------- Interactive Planar Geometry Lab (Chapter 5) ----------
  function initPlanarLab(root) {
    const canvas = root.querySelector("canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const statsEl = root.querySelector('[data-role="stats"]');

    const state = {
      mode: "triangulate",
      join: "round",
      cap: "round",
      radius: 0.65,
      miterLimit: 2.2,
      useDelaunay: true,
      showConstruct: true,
      showCircum: false,
    };

    const cross2 = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);

    function ptInTri(p, a, b, c) {
      const c1 = cross2(a, b, p);
      const c2 = cross2(b, c, p);
      const c3 = cross2(c, a, p);
      return c1 >= -1e-9 && c2 >= -1e-9 && c3 >= -1e-9;
    }

    function circumcircle(a, b, c) {
      const ax = a[0];
      const ay = a[1];
      const bx = b[0] - ax;
      const by = b[1] - ay;
      const cx = c[0] - ax;
      const cy = c[1] - ay;
      const d = 2 * (bx * cy - by * cx);
      if (Math.abs(d) < 1e-12) return null;
      const b2 = bx * bx + by * by;
      const c2 = cx * cx + cy * cy;
      const ux = (cy * b2 - by * c2) / d;
      const uy = (bx * c2 - cx * b2) / d;
      return { cx: ax + ux, cy: ay + uy, r2: ux * ux + uy * uy };
    }

    function inCircumcircle(a, b, c, d) {
      const cc = circumcircle(a, b, c);
      if (!cc) return false;
      const dx = d[0] - cc.cx;
      const dy = d[1] - cc.cy;
      return dx * dx + dy * dy < cc.r2 - 1e-7;
    }

    // Build notched flange outer (CCW) + hexagonal through-hole (CW), bridge into one simple ring, ear-clip, then Lawson flip!
    function buildTriangulationScene(doDelaunay) {
      const outer = [
        [-4.2, -2.2],
        [4.2, -2.2],
        [4.2, 0.3],
        [2.6, 0.3],
        [2.6, 2.2],
        [-2.8, 2.2],
        [-4.2, 0.8],
      ];
      // Circular/10-gon hole centered at (-0.6, -0.35) in CW order
      const hole = [];
      const hN = 10;
      for (let i = 0; i < hN; i += 1) {
        const a = -(Math.PI * 2 * i) / hN;
        hole.push([-0.6 + 1.15 * Math.cos(a), -0.35 + 1.15 * Math.sin(a)]);
      }

      // Bridge rightmost hole vertex to visible outer vertex (index 1 = [4.2, -2.2])
      let hMax = 0;
      for (let i = 1; i < hole.length; i += 1) {
        if (hole[i][0] > hole[hMax][0]) hMax = i;
      }
      const oBridge = 1;
      const pts = [];
      const ringIdx = [];
      for (let i = 0; i < outer.length; i += 1) {
        pts.push(outer[i]);
        ringIdx.push(i);
      }
      const holeOffset = pts.length;
      for (let i = 0; i < hole.length; i += 1) pts.push(hole[i]);

      // Splice bridge: outer[0..oBridge], hole[hMax..hMax], outer[oBridge..end]
      const poly = [];
      for (let i = 0; i <= oBridge; i += 1) poly.push(i);
      for (let k = 0; k <= hole.length; k += 1) {
        poly.push(holeOffset + ((hMax + k) % hole.length));
      }
      poly.push(oBridge);
      for (let i = oBridge + 1; i < outer.length; i += 1) poly.push(i);

      // Constrained boundary edges (undirected pairs of vertex IDs that must not be flipped)
      const constrained = new Set();
      const edgeKey = (u, v) => (u < v ? `${u}:${v}` : `${v}:${u}`);
      for (let i = 0; i < outer.length; i += 1) {
        constrained.add(edgeKey(i, (i + 1) % outer.length));
      }
      for (let i = 0; i < hole.length; i += 1) {
        constrained.add(edgeKey(holeOffset + i, holeOffset + ((i + 1) % hole.length)));
      }

      // Ear clipping
      const tris = [];
      const work = poly.slice();
      let guard = 0;
      while (work.length > 3 && guard < 2000) {
        guard += 1;
        let clipped = false;
        for (let i = 0; i < work.length; i += 1) {
          const ip = (i + work.length - 1) % work.length;
          const inx = (i + 1) % work.length;
          const a = work[ip];
          const b = work[i];
          const c = work[inx];
          if (a === b || b === c || a === c) {
            work.splice(i, 1);
            clipped = true;
            break;
          }
          if (cross2(pts[a], pts[b], pts[c]) <= 1e-8) continue;
          let contains = false;
          for (let j = 0; j < work.length; j += 1) {
            const v = work[j];
            if (v === a || v === b || v === c) continue;
            if (ptInTri(pts[v], pts[a], pts[b], pts[c])) {
              contains = true;
              break;
            }
          }
          if (!contains) {
            tris.push([a, b, c]);
            work.splice(i, 1);
            clipped = true;
            break;
          }
        }
        if (!clipped) break;
      }
      if (work.length === 3 && cross2(pts[work[0]], pts[work[1]], pts[work[2]]) > 1e-8) {
        tris.push([work[0], work[1], work[2]]);
      }

      // Iterative Lawson edge flipping on unconstrained interior diagonals
      let flips = 0;
      if (doDelaunay) {
        let changed = true;
        let iter = 0;
        while (changed && iter < 120) {
          changed = false;
          iter += 1;
          const edgeMap = new Map();
          for (let ti = 0; ti < tris.length; ti += 1) {
            const t = tris[ti];
            for (let e = 0; e < 3; e += 1) {
              const u = t[e];
              const v = t[(e + 1) % 3];
              const opp = t[(e + 2) % 3];
              const key = edgeKey(u, v);
              if (constrained.has(key)) continue;
              const prev = edgeMap.get(key);
              if (!prev) {
                edgeMap.set(key, { ti, u, v, opp });
              } else {
                // Quad is (prev.u, prev.opp, prev.v, opp) in CCW?
                // prev tri is (prev.u, prev.v, prev.opp) CCW; curr tri is (v, u, opp) -> opposite orientation on shared edge
                const a = prev.u;
                const b = prev.v;
                const c = prev.opp;
                const d = opp;
                if (
                  cross2(pts[c], pts[a], pts[d]) > 1e-8 &&
                  cross2(pts[c], pts[d], pts[b]) > 1e-8 &&
                  inCircumcircle(pts[a], pts[b], pts[c], pts[d])
                ) {
                  tris[prev.ti] = [c, a, d];
                  tris[ti] = [c, d, b];
                  flips += 1;
                  changed = true;
                  break;
                }
              }
            }
            if (changed) break;
          }
        }
      }

      let minAngDeg = 180;
      for (const [i0, i1, i2] of tris) {
        const p = [pts[i0], pts[i1], pts[i2]];
        for (let k = 0; k < 3; k += 1) {
          const o = p[k];
          const u = p[(k + 1) % 3];
          const v = p[(k + 2) % 3];
          const ux = u[0] - o[0];
          const uy = u[1] - o[1];
          const vx = v[0] - o[0];
          const vy = v[1] - o[1];
          const lu = Math.hypot(ux, uy);
          const lv = Math.hypot(vx, vy);
          if (lu > 1e-9 && lv > 1e-9) {
            const deg = (Math.acos(clamp((ux * vx + uy * vy) / (lu * lv), -1, 1)) * 180) / Math.PI;
            if (deg < minAngDeg) minAngDeg = deg;
          }
        }
      }

      return { outer, hole, pts, tris, flips, minAngDeg };
    }

    function buildOffsetPolygon(spine, r, joinType, capType, miterLimit) {
      const segs = [];
      for (let i = 0; i + 1 < spine.length; i += 1) {
        const a = spine[i];
        const b = spine[i + 1];
        const dx = b[0] - a[0];
        const dy = b[1] - a[1];
        const len = Math.hypot(dx, dy);
        segs.push({ a, b, tx: dx / len, ty: dy / len, nx: -dy / len, ny: dx / len });
      }
      const miterMarks = [];
      const addArc = (out, cx, cy, a0, a1, cw) => {
        let sweep = cw ? a0 - a1 : a1 - a0;
        const tau = Math.PI * 2;
        sweep = ((sweep % tau) + tau) % tau;
        const steps = Math.max(2, Math.ceil((sweep * 14) / Math.PI));
        for (let s = 1; s < steps; s += 1) {
          const ang = a0 + (cw ? -1 : 1) * sweep * (s / steps);
          out.push([cx + r * Math.cos(ang), cy + r * Math.sin(ang)]);
        }
      };

      const addSideJoin = (out, p, n1x, n1y, n2x, n2y, isOuter, cwArc) => {
        const p1 = [p[0] + r * n1x, p[1] + r * n1y];
        const p2 = [p[0] + r * n2x, p[1] + r * n2y];
        out.push(p1);
        const dot = clamp(n1x * n2x + n1y * n2y, -0.999999, 1);
        const denom = 1 + dot;
        const mx = p[0] + (r * (n1x + n2x)) / denom;
        const my = p[1] + (r * (n1y + n2y)) / denom;
        const miterRatio = Math.hypot(mx - p[0], my - p[1]) / r;
        if (!isOuter) {
          // Inner reflex corner: intersect directly at miter
          out.push([mx, my]);
          return;
        }
        miterMarks.push({ p, m: [mx, my], clipped: miterRatio > miterLimit, ratio: miterRatio });
        if (joinType === "round") {
          addArc(out, p[0], p[1], Math.atan2(n1y, n1x), Math.atan2(n2y, n2x), cwArc);
        } else if (joinType === "miter") {
          if (miterRatio <= miterLimit) {
            out.push([mx, my]);
          } else {
            // Clip miter at miterLimit * r along bisector
            const bx = n1x + n2x;
            const by = n1y + n2y;
            const bl = Math.hypot(bx, by) || 1;
            const ux = bx / bl;
            const uy = by / bl;
            const tx = -uy;
            const ty = ux;
            const dLim = miterLimit * r;
            const h = Math.tan(Math.acos(clamp(bl / 2, -1, 1))) * (Math.hypot(mx - p[0], my - p[1]) - dLim);
            out.push([p[0] + dLim * ux - h * tx, p[1] + dLim * uy - h * ty]);
            out.push([p[0] + dLim * ux + h * tx, p[1] + dLim * uy + h * ty]);
          }
        } else if (joinType === "square") {
          const bx = n1x + n2x;
          const by = n1y + n2y;
          const bl = Math.hypot(bx, by) || 1;
          const ux = bx / bl;
          const uy = by / bl;
          const halfW = r * Math.tan(Math.acos(clamp(bl / 2, -1, 1)) * 0.5);
          out.push([p[0] + r * ux + halfW * (-uy), p[1] + r * uy + halfW * ux]);
          out.push([p[0] + r * ux - halfW * (-uy), p[1] + r * uy - halfW * ux]);
        }
        out.push(p2);
      };

      const addCap = (out, p, tx, ty, nx, ny) => {
        const pLeft = [p[0] + r * nx, p[1] + r * ny];
        const pRight = [p[0] - r * nx, p[1] - r * ny];
        out.push(pLeft);
        if (capType === "round") {
          addArc(out, p[0], p[1], Math.atan2(ny, nx), Math.atan2(-ny, -nx), true);
        } else if (capType === "square") {
          out.push([pLeft[0] + r * tx, pLeft[1] + r * ty]);
          out.push([pRight[0] + r * tx, pRight[1] + r * ty]);
        }
        out.push(pRight);
      };

      // Walk left side forward, end cap, right side backward, start cap
      const poly = [];
      for (let i = 0; i + 1 < segs.length; i += 1) {
        const s0 = segs[i];
        const s1 = segs[i + 1];
        const turn = s0.tx * s1.ty - s0.ty * s1.tx;
        addSideJoin(poly, s0.b, s0.nx, s0.ny, s1.nx, s1.ny, turn < 0, true);
      }
      const last = segs[segs.length - 1];
      addCap(poly, last.b, last.tx, last.ty, last.nx, last.ny);
      for (let i = segs.length - 1; i > 0; i -= 1) {
        const s1 = segs[i];
        const s0 = segs[i - 1];
        const turn = s0.tx * s1.ty - s0.ty * s1.tx;
        addSideJoin(poly, s0.b, -s1.nx, -s1.ny, -s0.nx, -s0.ny, turn > 0, true);
      }
      const first = segs[0];
      addCap(poly, first.a, -first.tx, -first.ty, -first.nx, -first.ny);
      return { poly, segs, miterMarks };
    }

    function syncUI() {
      root.querySelectorAll('[data-ctrl="mode"]').forEach((btn) => {
        btn.classList.toggle("is-active", btn.dataset.value === state.mode);
      });
      const rOut = root.querySelector('[data-readout="radius"]');
      if (rOut) rOut.textContent = `${state.radius.toFixed(2)} mm`;
      const mOut = root.querySelector('[data-readout="miter"]');
      if (mOut) mOut.textContent = `${state.miterLimit.toFixed(1)}x`;
    }

    root.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-ctrl]");
      if (!btn) return;
      if (btn.dataset.ctrl === "mode") {
        state.mode = btn.dataset.value;
        syncUI();
        render();
      }
    });
    root.addEventListener("input", (e) => {
      const el = e.target.closest("[data-ctrl]");
      if (!el) return;
      if (el.dataset.ctrl === "join") state.join = el.value;
      else if (el.dataset.ctrl === "cap") state.cap = el.value;
      else if (el.dataset.ctrl === "radius") state.radius = parseFloat(el.value);
      else if (el.dataset.ctrl === "miter") state.miterLimit = parseFloat(el.value);
      else if (el.dataset.ctrl === "delaunay") state.useDelaunay = el.checked;
      else if (el.dataset.ctrl === "construct") state.showConstruct = el.checked;
      else if (el.dataset.ctrl === "circum") state.showCircum = el.checked;
      syncUI();
      render();
    });

    function render() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(320, Math.round(rect.width || 720));
      const height = Math.max(260, Math.round(rect.height || 380));
      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#0b1116";
      ctx.fillRect(0, 0, width, height);

      const scale = Math.min((width - 90) / 10.2, (height - 70) / 6.0);
      const toS = (p) => [width * 0.5 + p[0] * scale, height * 0.5 - p[1] * scale];

      // Subtle background grid
      ctx.strokeStyle = "rgba(255,255,255,0.04)";
      ctx.lineWidth = 1;
      for (let x = -5; x <= 5; x += 1) {
        const sx = toS([x, 0])[0];
        ctx.beginPath();
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx, height);
        ctx.stroke();
      }
      for (let y = -3; y <= 3; y += 1) {
        const sy = toS([0, y])[1];
        ctx.beginPath();
        ctx.moveTo(0, sy);
        ctx.lineTo(width, sy);
        ctx.stroke();
      }

      if (state.mode === "triangulate") {
        const scene = buildTriangulationScene(state.useDelaunay);
        // Fill triangles
        for (const [i0, i1, i2] of scene.tris) {
          const a = toS(scene.pts[i0]);
          const b = toS(scene.pts[i1]);
          const c = toS(scene.pts[i2]);
          ctx.fillStyle = "rgba(51, 182, 247, 0.12)";
          ctx.strokeStyle = "rgba(51, 182, 247, 0.52)";
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(a[0], a[1]);
          ctx.lineTo(b[0], b[1]);
          ctx.lineTo(c[0], c[1]);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        // Optional circumcircles for first 4 interior triangles
        if (state.showCircum) {
          ctx.save();
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = "rgba(192, 132, 252, 0.45)";
          ctx.lineWidth = 1;
          for (let k = 0; k < Math.min(scene.tris.length, 6); k += 2) {
            const [i0, i1, i2] = scene.tris[k];
            const cc = circumcircle(scene.pts[i0], scene.pts[i1], scene.pts[i2]);
            if (cc && Math.sqrt(cc.r2) < 4.5) {
              const sc = toS([cc.cx, cc.cy]);
              ctx.beginPath();
              ctx.arc(sc[0], sc[1], Math.sqrt(cc.r2) * scale, 0, Math.PI * 2);
              ctx.stroke();
            }
          }
          ctx.restore();
        }
        // Draw CCW outer (cyan) and CW hole (amber)
        const drawRing = (ring, color) => {
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ring.forEach((pt, idx) => {
            const s = toS(pt);
            if (idx === 0) ctx.moveTo(s[0], s[1]);
            else ctx.lineTo(s[0], s[1]);
          });
          ctx.closePath();
          ctx.stroke();
        };
        drawRing(scene.outer, "#33b6f7");
        drawRing(scene.hole, "#e2b866");
        if (state.showConstruct) {
          for (const pt of scene.pts) {
            const s = toS(pt);
            ctx.fillStyle = "#e2b866";
            ctx.beginPath();
            ctx.arc(s[0], s[1], 3, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        if (statsEl) {
          statsEl.textContent =
            `Mode: Constrained Triangulation  ·  Triangles: ${scene.tris.length}  ·  ` +
            `Lawson flips: ${scene.flips}  ·  Min interior angle: ${scene.minAngDeg.toFixed(1)} deg`;
        }
      } else if (state.mode === "offset") {
        const spine = [
          [-3.8, -1.2],
          [-1.3, 1.4],
          [0.9, -1.3],
          [3.6, 0.7],
        ];
        const res = buildOffsetPolygon(spine, state.radius, state.join, state.cap, state.miterLimit);
        // Fill offset polygon
        ctx.fillStyle = "rgba(51, 182, 247, 0.18)";
        ctx.strokeStyle = "#33b6f7";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        res.poly.forEach((pt, idx) => {
          const s = toS(pt);
          if (idx === 0) ctx.moveTo(s[0], s[1]);
          else ctx.lineTo(s[0], s[1]);
        });
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Spine polyline
        ctx.strokeStyle = "#e2b866";
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        spine.forEach((pt, idx) => {
          const s = toS(pt);
          if (idx === 0) ctx.moveTo(s[0], s[1]);
          else ctx.lineTo(s[0], s[1]);
        });
        ctx.stroke();
        ctx.setLineDash([]);

        if (state.showConstruct) {
          for (const seg of res.segs) {
            const mid = [(seg.a[0] + seg.b[0]) * 0.5, (seg.a[1] + seg.b[1]) * 0.5];
            const tip = [mid[0] + seg.nx * state.radius, mid[1] + seg.ny * state.radius];
            const sm = toS(mid);
            const st = toS(tip);
            ctx.strokeStyle = "rgba(91, 206, 138, 0.75)";
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(sm[0], sm[1]);
            ctx.lineTo(st[0], st[1]);
            ctx.stroke();
          }
          for (const mk of res.miterMarks) {
            const sp = toS(mk.p);
            const sm = toS(mk.m);
            ctx.strokeStyle = mk.clipped ? "#e07b8a" : "rgba(192, 132, 252, 0.8)";
            ctx.lineWidth = 1.4;
            ctx.setLineDash([3, 3]);
            ctx.beginPath();
            ctx.moveTo(sp[0], sp[1]);
            ctx.lineTo(sm[0], sm[1]);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillStyle = mk.clipped ? "#e07b8a" : "#c084fc";
            ctx.beginPath();
            ctx.arc(sm[0], sm[1], 3.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        const clippedCount = res.miterMarks.filter((m) => m.clipped).length;
        if (statsEl) {
          statsEl.textContent =
            `Mode: Stroke Offset (${state.join} join, ${state.cap} cap)  ·  Radius: ${state.radius.toFixed(2)} mm  ·  ` +
            `Output vertices: ${res.poly.length}  ·  Miter-clipped corners: ${clippedCount}`;
        }
      } else {
        // Planar Arrangement & Half-Edge Face Extraction visualization
        const segs = [
          [[-4.0, -1.6], [4.0, -1.6]],
          [[-4.0, 1.6], [4.0, 1.6]],
          [[-3.2, -2.2], [-3.2, 2.2]],
          [[3.2, -2.2], [3.2, 2.2]],
          [[-1.6, -2.2], [1.6, 2.2]],
          [[-1.6, 2.2], [1.6, -2.2]],
        ];
        // Draw filled extracted bounded faces (4 inner regions formed by the X inside the rectangle)
        const faces = [
          { pts: [[-3.2, -1.6], [-1.16, -1.6], [0, 0], [-1.16, 1.6], [-3.2, 1.6]], color: "rgba(51, 182, 247, 0.18)" },
          { pts: [[1.16, -1.6], [3.2, -1.6], [3.2, 1.6], [1.16, 1.6], [0, 0]], color: "rgba(91, 206, 138, 0.18)" },
          { pts: [[-1.16, 1.6], [0, 0], [1.16, 1.6]], color: "rgba(192, 132, 252, 0.18)" },
          { pts: [[-1.16, -1.6], [1.16, -1.6], [0, 0]], color: "rgba(226, 184, 102, 0.18)" },
        ];
        for (const f of faces) {
          ctx.fillStyle = f.color;
          ctx.beginPath();
          f.pts.forEach((pt, idx) => {
            const s = toS(pt);
            if (idx === 0) ctx.moveTo(s[0], s[1]);
            else ctx.lineTo(s[0], s[1]);
          });
          ctx.closePath();
          ctx.fill();
        }
        // Raw input segments (including dangling stubs outside the rectangle!)
        ctx.strokeStyle = "rgba(224, 123, 138, 0.55)";
        ctx.lineWidth = 1.6;
        ctx.setLineDash([5, 4]);
        for (const [a, b] of segs) {
          const sa = toS(a);
          const sb = toS(b);
          ctx.beginPath();
          ctx.moveTo(sa[0], sa[1]);
          ctx.lineTo(sb[0], sb[1]);
          ctx.stroke();
        }
        ctx.setLineDash([]);
        // Surviving bounded arrangement edges (solid cyan)
        const kept = [
          [[-3.2, -1.6], [3.2, -1.6]],
          [[3.2, -1.6], [3.2, 1.6]],
          [[3.2, 1.6], [-3.2, 1.6]],
          [[-3.2, 1.6], [-3.2, -1.6]],
          [[-1.16, -1.6], [1.16, 1.6]],
          [[-1.16, 1.6], [1.16, -1.6]],
        ];
        ctx.strokeStyle = "#33b6f7";
        ctx.lineWidth = 2.4;
        for (const [a, b] of kept) {
          const sa = toS(a);
          const sb = toS(b);
          ctx.beginPath();
          ctx.moveTo(sa[0], sa[1]);
          ctx.lineTo(sb[0], sb[1]);
          ctx.stroke();
        }
        if (state.showConstruct) {
          const verts = [
            [-3.2, -1.6], [-1.16, -1.6], [1.16, -1.6], [3.2, -1.6],
            [-3.2, 1.6], [-1.16, 1.6], [1.16, 1.6], [3.2, 1.6], [0, 0],
          ];
          for (const v of verts) {
            const s = toS(v);
            ctx.fillStyle = "#e2b866";
            ctx.beginPath();
            ctx.arc(s[0], s[1], 3.8, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        if (statsEl) {
          statsEl.textContent =
            "Mode: Planar Arrangement (planar_contours.cpp)  ·  6 crossing segments -> 9 split vertices  ·  4 bounded faces extracted (dangling stubs discarded)";
        }
      }
    }

    syncUI();
    render();
    window.addEventListener("resize", render);
  }
  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll("[data-geometer-curve-lab]").forEach(initCurveLab);
    document.querySelectorAll("[data-geometer-planar-lab]").forEach(initPlanarLab);
  });
})();
