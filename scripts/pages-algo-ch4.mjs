// @ts-check

import { pageShell } from "./pages-algo-shell.mjs";

export function renderCurveFittingPage(catalogDigest) {
  return pageShell({
    title: "Polyline Chaining, Circular Arc Recovery & Cubic Bézier Fitting",
    description:
      "C++ implementation deep dive into Geometer's illustration_curves.cpp: degree-2 polyline chaining, exact-span collinear merging, 1-DOF endpoint-constrained Gauss-Newton arc recovery, exact Hausdorff chord bulge, face-pair provenance, and Philip Schneider's G1 cubic Bézier solver.",
    activeSlug: "curves",
    catalogDigest,
    content: `    <section class="hero">
      <p class="eyebrow">Chapter 04 &middot; src/cpp/lib/illustration_curves.cpp</p>
      <h1>Polyline Chaining, Circular Arc Recovery &amp; Cubic B&eacute;zier Fitting</h1>
      <p class="lede">
        Projected CAD linework leaves Fast Vector HLR and Fast Mesh Shadow Outline as an unordered soup of tiny
        2-point chords: hundreds to thousands of disconnected line segments that inflate SVG files, shatter smooth
        fillets into facets, and erase every circle in the original solid. Inside <code>illustration_curves.cpp</code>,
        Geometer reconstructs continuous polylines, eliminates straight-edge subdivisions without quadratic arc drift,
        recovers exact minor circular arcs through a 1-DOF endpoint-constrained Gauss-Newton solver, and fits
        <em>G</em><sup>1</sup> cubic B&eacute;zier splines to oblique ellipses and freeform silhouettes.
      </p>
    </section>

    <section class="section" aria-labelledby="curve-lab-heading">
      <div class="section-head">
        <h2 id="curve-lab-heading">Interactive Curve-Fitting Lab</h2>
        <span class="badge">Switch between lines, arcs &amp; curves &middot; Inspect chord bulge &amp; B&eacute;zier handles</span>
      </div>
      <div class="viz-shell" data-geometer-curve-lab>
        <div class="viz-toolbar">
          <div class="viz-group" role="group" aria-label="Line output mode">
            <button type="button" class="viz-btn" data-ctrl="mode" data-value="lines">lines (polylines)</button>
            <button type="button" class="viz-btn" data-ctrl="mode" data-value="arcs">arcs (lines + arcs)</button>
            <button type="button" class="viz-btn is-active" data-ctrl="mode" data-value="curves">curves (+ G&sup1; B&eacute;ziers)</button>
          </div>
          <div class="viz-group">
            <label class="viz-select">Profile
              <select data-ctrl="shape">
                <option value="switch" selected>Tactile Switch Wall + 0.25 mm Fillets</option>
                <option value="ellipse">Oblique Projected Cylinder (Ellipse, 64 chords)</option>
                <option value="cylinder">Coarse CAD Cylinder (24 chords)</option>
                <option value="dodecagon">Regular 12-Gon (15&deg; half-angle reject)</option>
                <option value="scurve">Inflecting S-Curve (Opposite Arcs)</option>
              </select>
            </label>
          </div>
        </div>
        <div class="viz-stage">
          <canvas aria-label="Interactive polyline chaining, circular arc recovery, and cubic Bezier fitting demonstration"></canvas>
        </div>
        <div class="viz-controls">
          <label class="viz-range">Tolerance <input type="range" min="1" max="50" step="1" value="5" data-ctrl="tol"> <span data-readout="tol">5 &mu;m</span></label>
          <label class="viz-check"><input type="checkbox" checked data-ctrl="verts"> Input vertices (amber)</label>
          <label class="viz-check"><input type="checkbox" checked data-ctrl="construct"> Arc centers &amp; B&eacute;zier handles</label>
          <label class="viz-check"><input type="checkbox" data-ctrl="break-guard"> Disable bulge guard (show naive wall-bulge trap)</label>
        </div>
        <div class="viz-statusbar">
          <span data-role="stats">Initializing curve fitter&hellip;</span>
          <span class="viz-hint">Legend: <span class="legend-sil">Arc</span> / <span class="legend-bez">Cubic B&eacute;zier</span> / white Line / rose raw halo</span>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="contracts-heading">
      <div class="section-head">
        <h2 id="contracts-heading">The Opening Problem: Chord Soup vs. Three Explicit Output Contracts</h2>
        <span class="badge">mesh-illustration-geometry-c0.tsp</span>
      </div>
      <p>
        Tessellation turns every analytic cylinder, fillet, chamfer blend, and mounting bore into a triangle mesh.
        Once hidden-line removal clips those triangle edges against occluders, or <code>Clipper2</code> unions their
        projected silhouettes, the resulting 2D geometry arrives as a flat bag of independent
        <code>(x1, y1) &rarr; (x2, y2)</code> chords in arbitrary order. A single 4&nbsp;mm mounting hole fragments
        into twenty-four to sixty-four disconnected edges; a connector housing with filleted pins scatters thousands.
      </p>
      <p>
        Passing raw chords straight to downstream tools hurts every consumer in a different way. Web and print
        renderers pay an order-of-magnitude SVG size penalty while losing proper stroke-join mitering across broken
        vertices. Fabrication and CAD lowering targets &mdash; Gerber <code>G02</code>/<code>G03</code>, DXF
        <code>ARC</code> and bulge polylines, or SVERC paths &mdash; lose true circular arcs altogether and choke on
        micro-segment feeds. Meanwhile, vector graphics engines such as SVG and <code>GeomPath2D</code> want native
        cubic B&eacute;ziers whenever an orthographic tilt projects a circle into an ellipse. Rather than forcing one
        compromise on every caller, <code>IllustrationLineModeC0</code> offers three explicit contracts controlled by a
        single vertex tolerance <code>arc_tolerance_mm</code> (default <code>0.005&nbsp;mm</code> =
        <code>5&nbsp;&mu;m</code>, schema range <code>[10<sup>&minus;6</sup>, 1.0]&nbsp;mm</code>):
      </p>

      <div class="grid">
        <article class="card">
          <p class="card-kicker">line_mode: "lines"</p>
          <h3>Chained Straight Polylines</h3>
          <p>
            Welds endpoints at 1&nbsp;nm, strips undirected duplicates, walks maximal degree-2 chains, rotates closed
            seams onto sharp corners, and collapses exact collinear runs within <code>0.1&nbsp;&mu;m</code>. Zero
            curve approximation: every emitted segment stays <code>kind: "line"</code>.
          </p>
        </article>

        <article class="card">
          <p class="card-kicker">line_mode: "arcs" (Default)</p>
          <h3>Lines + Minor Circular Arcs</h3>
          <p>
            Adds endpoint-pinned minor circular arcs (<code>kind: "circular_arc_by_radius"</code>, sweep
            <code>15&deg;&ndash;150&deg;</code>, <code>major_arc: false</code>). Maps directly to native circular
            primitives in SVG (<code>A</code>), DXF (<code>ARC</code> / bulge), Gerber (<code>G02</code>/<code>G03</code>),
            and SVERC fabrication paths.
          </p>
        </article>

        <article class="card">
          <p class="card-kicker">line_mode: "curves"</p>
          <h3>Lines + Arcs + G<sup>1</sup> Cubic B&eacute;ziers</h3>
          <p>
            Preserves true circles as circular arcs first, then hands non-circular smooth spans &mdash; oblique
            projected cylinder rims, gull-wing leads, freeform profiles &mdash; to Philip Schneider&rsquo;s
            <em>Graphics Gems</em> <em>G</em><sup>1</sup> cubic B&eacute;zier fitter (<code>kind: "bezier"</code>) for
            SVG (<code>C</code>) and <code>GeomPath2D</code>.
          </p>
        </article>
      </div>
    </section>

    <section class="section" aria-labelledby="curve-steps-heading">
      <div class="section-head">
        <h2 id="curve-steps-heading">Seven-Stage Geometric Walkthrough</h2>
        <span class="badge">illustration_curves.cpp (2,056 lines)</span>
      </div>

      <!-- STAGE 1 -->
      <div class="algo-step">
        <h3>1. Degree-2 Graph Chaining &amp; Corner Seam Rotation (<code>chain_run</code>, <code>orient_closed_chain_seam</code>)</h3>
        <p>
          You cannot recognize a curve until its chords stand in order. Before building any graph,
          <code>optimize_lines_to_paths()</code> partitions input segments into contiguous runs sharing identical
          color, stroke width (within <code>10<sup>&minus;15</sup></code>), and HLR depth layer so styling boundaries
          never blur together. Inside each run, <code>chain_run()</code> turns the raw segment list into an undirected
          graph by quantizing every endpoint onto a <code>1&nbsp;nm</code> integer lattice
          (<code>kWeldScale = 1.0e6</code> in millimeter units):
        </p>
        <pre><code>QuantizedKey quantize_point(Vec2 p) {
    return { llround(p[0] * 1.0e6), llround(p[1] * 1.0e6) };   // 1 nm weld grid
}</code></pre>
        <p>
          One nanometer is coarse enough to weld shared double-precision endpoints that drifted by a few ULPs during
          projection, yet six orders of magnitude finer than any physical mechanical feature. As each chord enters the
          adjacency map, zero-length degenerates (<code>ak == bk</code>) are discarded immediately, and any chord
          whose undirected key pair <code>{ak, bk}</code> already exists at <code>adjacency[ak]</code> is skipped as a
          duplicate. Deduplicating up front matters: a single double-emitted edge raises both endpoint degrees by one
          and turns a smooth chain into a false branch.
        </p>
        <p>
          With clean vertex degrees in hand, Geometer decomposes the graph into maximal unbranched trails in two
          passes, much like extracting Eulerian paths between junctions. The first pass scans for every unused segment
          touching a vertex whose degree is <em>not</em> 2 &mdash; either a degree-1 open endpoint or a
          degree&nbsp;&ge;&nbsp;3 T-junction &mdash; and walks forward from that vertex only as long as
          <code>curr_key != start_key</code> and <code>adjacency[curr_key].size() == 2</code>. Stopping at every
          degree&nbsp;&ne;&nbsp;2 vertex guarantees that a curve fitter will never wander across a T-junction onto an
          unrelated branch. Once the first pass finishes, every remaining unused segment belongs to a pure closed
          degree-2 cycle; the second pass traces each cycle back to its starting key and snaps
          <code>pts.back() = pts.front()</code> verbatim so closed loops carry exact endpoint identity.
        </p>
        <p>
          There is still one subtle snag on closed cycles. Pass&nbsp;2 begins walking at whichever edge happened to sit
          first in the input buffer. On a rounded rectangle or slotted mounting flange, that arbitrary starting vertex
          frequently lands right in the middle of a 90&deg; corner fillet, cleaving a six-chord arc into two
          three-chord stubs pinned to opposite ends of the point array. <code>orient_closed_chain_seam()</code> fixes
          this in one linear sweep: it evaluates the turning angle at every vertex around the loop and, whenever the
          sharpest corner exceeds <code>kCornerSeamThresholdRad = 20&deg;</code>, cyclically rotates the point array so
          <code>pts[0]</code> rests directly on that sharpest corner. Every smooth fillet now lies unbroken in the
          interior of the chain, while pure smooth circles (whose vertices all turn by less than 20&deg;) pass through
          untouched for balanced multi-arc splitting in Stage&nbsp;4.
        </p>
      </div>

      <!-- STAGE 2 -->
      <div class="algo-step">
        <h3>2. Exact-Span Collinear Simplification vs. Quadratic Drift (<code>collapse_collinear</code>)</h3>
        <p>
          Once chords are chained, straight walls still bristle with redundant vertices left behind by triangle
          diagonals and Clipper2 intersection splits. Leaving those tiny straight sub-chords in place skews chord-length
          medians and inflates output size, yet removing them carelessly is one of the oldest traps in 2D computational
          geometry. A greedy local collinearity test looks harmless on paper and quietly chews shallow circular arcs
          into polygons.
        </p>

        <aside class="algo-note">
          <p class="algo-note-title">Primer: Why Greedy Local Collinearity Drifts Quadratically on Shallow Arcs</p>
          <p>
            Imagine equal chords of length <em>s</em> stepping around a circle of radius <em>R</em>. Suppose a greedy
            simplifier holds an anchor <em>p</em><sub>0</sub> and tries to extend the chord to <em>p<sub>k</sub></em>
            by checking only the perpendicular distance of the most recently added interior vertex
            <em>p</em><sub><em>k</em>&minus;1</sub> from the chord (<em>p</em><sub>0</sub>, <em>p<sub>k</sub></em>).
            Because <em>p</em><sub><em>k</em>&minus;1</sub> partitions the arc span <em>L</em> &approx; <em>k s</em>
            into lengths (<em>k</em>&minus;1)<em>s</em> and <em>s</em>, the power-of-a-point theorem gives its
            perpendicular distance to the chord as:
          </p>
          <pre><code>h_k  = dist(p_{k-1}, chord(p_0, p_k))  &approx;  ((k - 1) * s^2) / (2 * R)</code></pre>
          <p>
            The true maximum deviation from the chord does not sit at <em>p</em><sub><em>k</em>&minus;1</sub>,
            however; it sits at the midpoint <em>p</em><sub><em>k</em>/2</sub>, where both halves have length
            <em>k s</em> / 2 and the sagitta grows <strong>quadratically</strong> in <em>k</em>:
          </p>
          <pre><code>S_k  &approx;  (k * s)^2 / (8 * R)  =  (k^2 * s^2) / (8 * R)  &approx;  (k / 4) * h_k</code></pre>
          <p>
            By <em>k</em>&nbsp;=&nbsp;40 chords, the true arc midpoint has drifted <strong>ten times</strong> farther
            from the replacement chord than the newest vertex test reports. An even simpler 3-point local test
            <code>dist(p_i, chord(p_{i-1}, p_{i+1}))</code> is worse still: across a two-chord span of length
            <code>2s</code> it only ever sees the constant sagitta <em>s</em><sup>2</sup> / (2<em>R</em>), allowing a
            large shallow circle to collapse into a coarse polygon.
          </p>
        </aside>

        <p>
          The classic global alternative, <strong>Ramer-Douglas-Peucker (RDP)</strong>, avoids quadratic drift because
          it measures every interior point against the candidate chord before subdividing at the farthest outlier. Yet
          RDP carries a subtler drawback for mechanical CAD profiles: when a long straight wall meets a tangent
          circular fillet, RDP evaluates the combined span and can legally discard the exact tangent vertex, tilting
          the straight wall slightly into the fillet as long as the tilted chord stays within &epsilon;. That single
          dropped tangent vertex shifts the fillet&rsquo;s start point and degrades downstream arc fitting.
        </p>
        <p>
          <code>collapse_collinear()</code> takes a stricter route. Walking forward from each <code>anchor</code> at a
          tight tolerance of <code>kCollinearToleranceMm = 10<sup>&minus;4</sup>&nbsp;mm</code>
          (<code>0.1&nbsp;&mu;m</code>, tightened further to <code>min(0.1&nbsp;&mu;m, 0.25 &times; arc_tolerance_mm)</code>
          when curve fitting is active), it uses the newest interior point&rsquo;s distance
          <code>latest_perp &gt; max_dev_mm</code> strictly as an <em>O</em>(1) fast-reject pre-check. Whenever that
          pre-check passes, the inner loop verifies <strong>every</strong> interior vertex
          <code>k &isin; (anchor, candidate)</code> against two conditions: its exact perpendicular distance to the
          chord <code>|(p<sub>k</sub> &minus; a) &times; (b &minus; a)| / |b &minus; a|</code> must stay within
          <code>max_dev_mm</code>, and its normalized forward projection
          <code>proj = ((p<sub>k</sub> &minus; a) &middot; (b &minus; a)) / |b &minus; a|<sup>2</sup></code> must
          advance monotonically inside <code>(0, 1)</code> (<code>proj &gt; prev_proj &minus; 10<sup>&minus;6</sup></code>).
          That monotonic projection guard prevents a 180&deg; hairpin foldback from ever collapsing into a stub, while
          the <code>0.1&nbsp;&mu;m</code> exact-span check leaves every tangent vertex anchored right where the wall
          meets the fillet.
        </p>

        <figure class="diagram">
          <svg viewBox="0 0 920 222" role="img" aria-label="Comparison of quadratic sagitta drift on a shallow arc versus Geometer's exact-span collinear simplification with monotonic projection">
            <!-- Left Panel: Quadratic drift -->
            <rect x="16" y="14" width="430" height="194" class="d-box" />
            <text x="34" y="37" class="d-label-rose">GREEDY LOCAL CHECK VS. QUADRATIC DRIFT</text>
            <polyline points="54,158 114,116 174,90 234,80 294,90 354,116 414,158" fill="none" class="d-line" />
            <line x1="54" y1="158" x2="414" y2="158" class="d-warn-stroke" stroke-width="2" stroke-dasharray="6 4" />
            <line x1="234" y1="80" x2="234" y2="158" class="d-rose-stroke" stroke-width="2.2" />
            <text x="242" y="114" class="d-label-rose">S_k &approx; k&sup2;s&sup2; / 8R</text>
            <text x="242" y="129" class="d-sub">= (k / 4) &middot; h_k</text>
            <line x1="354" y1="116" x2="354" y2="158" class="d-ok-stroke" stroke-width="2" />
            <text x="362" y="143" class="d-label-ok">h_k</text>
            <circle cx="54" cy="158" r="4" class="d-accent-dot" />
            <circle cx="114" cy="116" r="3" class="d-accent-dot" />
            <circle cx="174" cy="90" r="3" class="d-accent-dot" />
            <circle cx="234" cy="80" r="4" class="d-rose-dot" />
            <circle cx="294" cy="90" r="3" class="d-accent-dot" />
            <circle cx="354" cy="116" r="4" class="d-ok-dot" />
            <circle cx="414" cy="158" r="4" class="d-accent-dot" />
            <text x="48" y="176" class="d-sub">p_0</text>
            <text x="218" y="72" class="d-sub">p_{k/2}</text>
            <text x="342" y="106" class="d-sub">p_{k-1}</text>
            <text x="404" y="176" class="d-sub">p_k</text>
            <text x="34" y="196" class="d-sub">Checking only p_{k-1} misses 10&times; midpoint drift at k=40</text>

            <!-- Right Panel: Exact-span check -->
            <rect x="466" y="14" width="438" height="194" class="d-box" />
            <text x="484" y="37" class="d-label-ok">EXACT-SPAN CHECK (collapse_collinear)</text>
            <rect x="498" y="96" width="336" height="44" class="d-ok-box" />
            <line x1="498" y1="118" x2="834" y2="118" class="d-ok-stroke" stroke-width="1.6" stroke-dasharray="5 3" />
            <polyline points="498,118 574,113 662,122 746,115 834,118 876,66" fill="none" class="d-line" />
            <circle cx="498" cy="118" r="4" class="d-accent-dot" />
            <circle cx="574" cy="113" r="3.5" class="d-ok-dot" />
            <circle cx="662" cy="122" r="3.5" class="d-ok-dot" />
            <circle cx="746" cy="115" r="3.5" class="d-ok-dot" />
            <circle cx="834" cy="118" r="4" class="d-accent-dot" />
            <circle cx="876" cy="66" r="4" class="d-rose-dot" />
            <line x1="574" y1="113" x2="574" y2="118" class="d-ok-stroke" stroke-width="1.5" />
            <line x1="662" y1="122" x2="662" y2="118" class="d-ok-stroke" stroke-width="1.5" />
            <line x1="746" y1="115" x2="746" y2="118" class="d-ok-stroke" stroke-width="1.5" />
            <text x="494" y="156" class="d-sub">anchor</text>
            <text x="612" y="156" class="d-sub">0 &lt; proj_1 &lt; proj_2 &lt; proj_3 &lt; 1</text>
            <text x="812" y="156" class="d-sub">best_next</text>
            <text x="504" y="88" class="d-label-ok">&plusmn;0.1 &mu;m band: all k verified</text>
            <text x="812" y="59" class="d-label-rose">fillet stop</text>
            <text x="484" y="196" class="d-sub">Tangent vertex at best_next stays anchored verbatim</text>
          </svg>
          <figcaption>
            Figure 4.1 &mdash; Left: checking only the newest interior vertex <code>p_{k-1}</code> allows quadratic
            midpoint drift <code>S_k &approx; (k/4) h_k</code>. Right: <code>collapse_collinear()</code> verifies every
            dropped vertex inside the <code>&le; 0.1 &mu;m</code> band with strictly increasing forward projection,
            stopping cleanly at the fillet tangent vertex.
          </figcaption>
        </figure>
      </div>

      <!-- STAGE 3 -->
      <div class="algo-step">
        <h3>3. The Anatomy of a Bulging Arc &amp; 1-DOF Endpoint-Constrained Least Squares (<code>test_arc_span</code>)</h3>
        <p>
          With collinear subdivisions removed, Geometer is ready to recover circular arcs. At first glance circle
          fitting feels solved in high-school geometry, yet running a textbook fitter on real electro-mechanical
          enclosures quickly turns up a striking failure: a perfectly flat switch housing wall suddenly inflates into
          a wide, bulging bow.
        </p>

        <aside class="algo-note">
          <p class="algo-note-title">Detective Story: The Pythagorean Blind Spot</p>
          <p>
            Picture a <code>5.5&nbsp;mm</code> straight metal switch wall joining a corner fillet whose first two chords
            measure just <code>0.032&nbsp;mm</code> each. That three-segment span contains four vertices: two far apart
            at the ends of the straight wall and two clustered tightly at the fillet. Since any three non-collinear
            points determine a unique circle and the fourth vertex sits only <code>32&nbsp;&mu;m</code> away, a single
            large-radius circle threads through all four vertices to within <code>5&nbsp;&mu;m</code>.
          </p>
          <p>
            To guard against such phantom arcs, an engineer naturally adds a chord-midpoint check: measure the distance
            <em>r<sub>m</sub></em> from the circle center <em>C</em> to each chord&rsquo;s midpoint
            <em>m</em>&nbsp;=&nbsp;(<em>p</em><sub>0</sub> + <em>p</em><sub>1</sub>)/2 and compare it with the
            theoretical chord distance &radic;(<em>R</em><sup>2</sup> &minus; (<em>L</em>/2)<sup>2</sup>).
            <strong>That check is algebraically blind.</strong> Whenever endpoints <em>p</em><sub>0</sub> and
            <em>p</em><sub>1</sub> lie on a circle of radius <em>R</em>, the right triangle
            (<em>C</em>, <em>m</em>, <em>p</em><sub>0</sub>) satisfies the Pythagorean theorem identically:
          </p>
          <pre><code>r_m  =  ||m - C||  &equiv;  sqrt(R^2 - (L / 2)^2)    (zero residual for any chord L &le; 2R)</code></pre>
          <p>
            Because the discrepancy vanishes identically regardless of how long the chord is, that
            <code>5.5&nbsp;mm</code> straight wall plus two <code>0.032&nbsp;mm</code> fillet chords passed both the
            vertex check and the midpoint check as a circular arc bowing <strong><code>258&nbsp;&mu;m</code></strong>
            away from the actual straight edge.
          </p>
        </aside>

        <p>
          A second trap hides inside the estimator itself. Computing a circle from a three-point circumcircle
          <code>(start, mid, end)</code> discards every other interior vertex, letting <code>1&nbsp;&mu;m</code>
          quantization jitter on a shallow span swing the estimated radius wildly. On the other hand, a free 3-DOF
          circle fit <code>(c<sub>x</sub>, c<sub>y</sub>, R)</code> pulls the fitted circle off the polyline&rsquo;s
          endpoints, opening cracks between neighboring primitives.
        </p>
        <p>
          <code>test_arc_span()</code> avoids both traps by pinning the span endpoints <code>a = pts[start]</code> and
          <code>b = pts[end]</code> verbatim and moving into <strong>chord-local coordinates</strong>. Place the origin
          at the chord midpoint <code>M = (a + b) / 2</code>, let <code>h<sub>0</sub> = |b &minus; a| / 2</code> be
          the half-chord, align the <code>+x</code> axis along the unit chord <code>u = (b &minus; a) / (2h<sub>0</sub>)</code>,
          and align <code>+y</code> along the left normal <code>n = (&minus;u<sub>y</sub>, u<sub>x</sub>)</code>. The
          pinned endpoints now sit at <code>a = (&minus;h<sub>0</sub>, 0)</code> and
          <code>b = (+h<sub>0</sub>, 0)</code>. Every circle passing through both endpoints must place its center on
          the perpendicular bisector at <code>(0, t)</code> with radius
          <code>R(t) = &radic;(h<sub>0</sub><sup>2</sup> + t<sup>2</sup>)</code>. A 3-DOF nonlinear fitting problem
          collapses into <strong>one scalar unknown <em>t</em></strong>.
        </p>
        <p>
          To initialize <em>t</em> without singularities on nearly flat spans, write the circle equation for each
          interior vertex <code>(x<sub>k</sub>, y<sub>k</sub>)</code>:
          <code>x<sub>k</sub><sup>2</sup> + (y<sub>k</sub> &minus; t)<sup>2</sup> = h<sub>0</sub><sup>2</sup> + t<sup>2</sup></code>,
          which cancels <em>t</em><sup>2</sup> and leaves <code>q<sub>k</sub> = 2 t y<sub>k</sub></code> where
          <code>q<sub>k</sub> = x<sub>k</sub><sup>2</sup> + y<sub>k</sub><sup>2</sup> &minus; h<sub>0</sub><sup>2</sup></code>.
          Solving directly for <em>t</em> would blow up as an arc approaches a straight line
          (<code>t &rarr; &infin;</code>), so Geometer solves instead for the inverse height
          <code>&beta; = 1 / (2t)</code>, which remains finite and smoothly approaches zero for flat spans. Weighting
          each interior vertex by its local arc-length footprint
          <code>w<sub>k</sub> = 0.5 &middot; (s<sub>k&minus;1</sub> + s<sub>k</sub>)</code> ensures that a dense
          cluster of short fillet chords cannot outvote a longer adjacent segment:
        </p>
        <pre><code>q_k  = x_k^2 + y_k^2 - h_0^2
w_k  = 0.5 * (seg_len[k - 1] + seg_len[k])
beta = sum(w_k * q_k * y_k) / sum(w_k * q_k^2)    // |beta| &lt; 0.5 / 500 mm =&gt; TooShallow
t_0  = 0.5 / beta</code></pre>
        <p>
          The algebraic estimate <code>t<sub>0</sub></code> lands remarkably close to the geometric optimum, though it
          implicitly weights radial errors by <code>2R</code>. Starting from <code>t<sub>0</sub></code>, Geometer
          polishes <em>t</em> directly against true Euclidean radial error using three iterations of chord-weighted
          <strong>1D Gauss-Newton</strong>.
        </p>

        <aside class="algo-note">
          <p class="algo-note-title">Primer: 1D Gauss-Newton from First Principles</p>
          <p>
            Suppose we want to minimize a weighted sum of squared nonlinear residuals
            <em>E</em>(<em>t</em>) = &Sigma;&nbsp;<em>w<sub>k</sub></em>&thinsp;<em>e<sub>k</sub></em>(<em>t</em>)<sup>2</sup>,
            where each signed geometric radial residual is
            <code>e_k(t) = r_k(t) &minus; R(t)</code> with
            <code>r_k(t) = &radic;(x_k<sup>2</sup> + (y_k &minus; t)<sup>2</sup>)</code> and
            <code>R(t) = &radic;(h_0<sup>2</sup> + t<sup>2</sup>)</code>. Gauss-Newton replaces each nonlinear residual
            near the current iterate <em>t</em> with its first-order tangent line,
            <em>e<sub>k</sub></em>(<em>t</em> + &Delta;<em>t</em>) &approx; <em>e<sub>k</sub></em>(<em>t</em>) + <em>g<sub>k</sub></em>(<em>t</em>)&thinsp;&Delta;<em>t</em>,
            where <code>g_k = de_k / dt</code> is the exact 1D Jacobian. Minimizing the resulting quadratic in
            &Delta;<em>t</em> gives a single scalar division with zero matrix algebra:
          </p>
          <pre><code>r_k = hypot(x_k, y_k - t),     R = hypot(h_0, t)
e_k = r_k - R                                      // signed geometric radial error
g_k = de_k / dt = -(y_k - t) / r_k  -  t / R       // exact derivative w.r.t. t
dt  = clamp(-sum(w_k * e_k * g_k) / sum(w_k * g_k^2), -max(0.5 * R, h_0), +max(0.5 * R, h_0))</code></pre>
          <p>
            Clamping <code>|dt| &le; max(0.5 R, h_0)</code> keeps every iterate safe even on pathological inputs, and
            the loop exits early once <code>|dt| &le; 10<sup>&minus;12</sup> max(1, R)</code>. Because our chord-local
            <code>+y</code> axis points to the left of <code>a &rarr; b</code>, the sign of <em>t</em> immediately
            determines arc orientation (<code>clockwise = (t &lt; 0)</code>), which must agree with the polyline&rsquo;s
            consistent interior turning sign <code>turn_sign</code>.
          </p>
        </aside>
      </div>

      <!-- STAGE 4 -->
      <div class="algo-step">
        <h3>4. Exact Closed-Form Hausdorff Chord Bulge, Coarse CAD Cylinders &amp; Closed Circles</h3>
        <p>
          Knowing that every vertex lies within <code>tol</code> of the fitted circle still only inspects a discrete
          set of points; it says nothing about the open straight segments spanning between them. To guarantee that the
          continuous circular arc faithfully tracks the continuous polyline &mdash; and to close the Pythagorean blind
          spot permanently &mdash; Geometer bounds the two-sided <strong>Hausdorff distance</strong> between every raw
          chord and the fitted arc.
        </p>

        <aside class="algo-note">
          <p class="algo-note-title">Primer: Hausdorff Distance &amp; Exact <em>O</em>(<em>m</em>) Chord Bulge</p>
          <p>
            The Hausdorff distance <em>d<sub>H</sub></em>(<em>A</em>, <em>B</em>) between two point sets is the worst
            closest-point discrepancy in either direction:
            max(sup<sub><em>a&isin;A</em></sub> inf<sub><em>b&isin;B</em></sub> ||<em>a</em>&minus;<em>b</em>||,
            sup<sub><em>b&isin;B</em></sub> inf<sub><em>a&isin;A</em></sub> ||<em>b</em>&minus;<em>a</em>||).
            Along any straight chord (<em>p<sub>k</sub></em>, <em>p</em><sub><em>k</em>+1</sub>), the Euclidean
            distance from a moving point <em>p</em>(<em>u</em>) to the circle center <em>C</em> is strictly convex in
            <em>u</em> &isin; [0, 1]. Its maximum occurs at the endpoints (already checked against <code>tol</code>),
            while its minimum occurs at the clamped orthogonal projection of <em>C</em> onto the chord:
          </p>
          <pre><code>u*      = clamp(((C - p_k) &middot; (p_{k+1} - p_k)) / ||p_{k+1} - p_k||^2, 0.0, 1.0)
q*      = p_k + u* * (p_{k+1} - p_k)
r_min,k = ||q* - C||
bulge_k = |R - r_min,k|       // exact closed-form chord bulge, O(m) across m chords, zero sampling</code></pre>
        </aside>

        <figure class="diagram">
          <svg viewBox="0 0 920 268" role="img" aria-label="Left: 1-DOF chord-local circle parameterization and exact closed-form chord bulge R minus r_min. Right: the Pythagorean blind-spot trap on a 5.5 mm straight wall plus two 0.032 mm fillet chords">
            <!-- Left Panel: 1-DOF chord-local frame + exact chord bulge -->
            <rect x="16" y="14" width="434" height="240" class="d-box" />
            <text x="34" y="37" class="d-label-accent">1-DOF CHORD-LOCAL FIT &amp; EXACT CHORD BULGE</text>
            <path d="M 86 148 A 170 170 0 0 1 386 148" fill="none" class="d-ok-stroke" stroke-width="2.4" />
            <polyline points="86,148 160,76 312,76 386,148" fill="none" class="d-line" stroke-width="1.6" />
            <line x1="86" y1="148" x2="386" y2="148" class="d-divider" />
            <line x1="236" y1="76" x2="236" y2="228" class="d-divider" />
            <line x1="236" y1="58" x2="236" y2="76" class="d-rose-stroke" stroke-width="3" />
            <line x1="236" y1="228" x2="386" y2="148" class="d-warn-stroke" stroke-width="1.5" stroke-dasharray="5 3" />
            <circle cx="86" cy="148" r="4" class="d-accent-dot" />
            <circle cx="386" cy="148" r="4" class="d-accent-dot" />
            <circle cx="160" cy="76" r="3.5" class="d-ok-dot" />
            <circle cx="312" cy="76" r="3.5" class="d-ok-dot" />
            <circle cx="236" cy="76" r="3.5" class="d-rose-dot" />
            <circle cx="236" cy="148" r="3" class="d-accent-dot" />
            <circle cx="236" cy="228" r="4" class="d-warn-dot" />
            <text x="38" y="164" class="d-sub">a=(-h_0,0)</text>
            <text x="352" y="164" class="d-sub">b=(+h_0,0)</text>
            <text x="244" y="69" class="d-label-rose">|R - r_min,k|</text>
            <text x="244" y="92" class="d-sub">q* (u*)</text>
            <text x="244" y="138" class="d-sub">M=(0,0)</text>
            <text x="244" y="193" class="d-sub">t (1 DOF)</text>
            <text x="314" y="205" class="d-label-warn">R = &radic;(h_0&sup2; + t&sup2;)</text>
            <text x="206" y="244" class="d-sub">C = (0, t)</text>

            <!-- Right Panel: Pythagorean blind-spot trap -->
            <rect x="466" y="14" width="438" height="240" class="d-box" />
            <text x="484" y="37" class="d-label-rose">THE PYTHAGOREAN BLIND-SPOT TRAP (REJECTED)</text>
            <path d="M 496 154 A 341 341 0 0 0 854 128" fill="none" class="d-rose-stroke" stroke-width="2.2" stroke-dasharray="6 4" />
            <polyline points="496,154 812,154 836,144 854,128" fill="none" class="d-line" stroke-width="2.2" />
            <line x1="654" y1="154" x2="654" y2="193" class="d-rose-stroke" stroke-width="2.4" />
            <circle cx="496" cy="154" r="4" class="d-accent-dot" />
            <circle cx="812" cy="154" r="4" class="d-accent-dot" />
            <circle cx="836" cy="144" r="3.5" class="d-warn-dot" />
            <circle cx="854" cy="128" r="4" class="d-accent-dot" />
            <circle cx="654" cy="154" r="3.5" class="d-rose-dot" />
            <text x="540" y="143" class="d-text">5.5 mm straight wall</text>
            <text x="892" y="116" text-anchor="end" class="d-label-warn">2&times; 0.032 mm fillet</text>
            <text x="664" y="176" class="d-label-rose">bulge = 258 &mu;m</text>
            <text x="484" y="216" class="d-sub">Naive midpoint residual: r_m - &radic;(R&sup2;-(L/2)&sup2;) &equiv; 0</text>
            <text x="484" y="234" class="d-label-ok">Rejected: chord_bulge, seg &gt; 0.45&middot;L, seg &gt; 4&middot;median</text>
          </svg>
          <figcaption>
            Figure 4.2 &mdash; Left: pinning endpoints at <code>(&plusmn;h_0, 0)</code> reduces circle fitting to one
            scalar parameter <code>t</code> and yields the exact Hausdorff chord bulge <code>|R &minus; r_min,k|</code>.
            Right: the straight-wall-plus-fillet trap that defeats Pythagorean midpoint tests is immediately caught by
            exact chord bulge and chord-length balance.
          </figcaption>
        </figure>

        <p>
          Armed with an exact bulge measurement, we immediately face a real-world CAD trade-off. Meshes generated at
          coarse bounding-box deflection (typically <code>0.004 &times; bbox</code>) represent 4&ndash;5&nbsp;mm
          cylindrical capacitor cans and circular connector barrels with chords whose natural geometric sagitta is
          <code>25&ndash;38&nbsp;&mu;m</code> &mdash; five to seven times larger than the default
          <code>5&nbsp;&mu;m</code> vertex tolerance. Clamping chord bulge strictly to <code>5&nbsp;&mu;m</code> would
          reject genuine CAD cylinders and leave them faceted; relaxing chord bulge blindly would round off
          intentional hexagonal nuts and regular 12-gons into circles.
        </p>
        <p>
          Geometer resolves that tension with three complementary geometric bounds inside <code>test_arc_span()</code>.
          First, every chord&rsquo;s exact bulge must remain below the bounded ceiling
          <code>max_chord_bulge = max(tol, min(0.05&nbsp;mm, 0.01 &times; R))</code> (where
          <code>tol = min(arc_tolerance_mm, 0.02 &times; R)</code> and <code>kMaxChordBulgeCapMm = 0.05&nbsp;mm</code>),
          and on non-shallow spans no single chord may account for more than <code>0.25 &times; total_sagitta</code>.
          Second, every chord length must satisfy <code>seg_len &le; 2 R sin(14.75&deg;)</code>
          (<code>kMaxChordHalfAngleRad = 14.75&deg;</code>). That angle is chosen with surgical precision: a regular
          12-gon has a chord half-angle of <code>15&deg;</code> and is strictly rejected, whereas OCCT&rsquo;s default
          <code>0.5&nbsp;rad</code> (<code>28.65&deg;</code>) angular deflection produces a <code>14.32&deg;</code>
          chord half-angle and passes cleanly. Third, chord-length balance rejects any non-shallow span containing a
          segment longer than <code>0.45 &times; total_len</code> or <code>4.0 &times; median_len</code> (found in
          linear time via <code>std::nth_element</code>), while local turns above
          <code>kMaxLocalTurnRad = 35&deg;</code> keep mechanical corners sharp and interior vertices are required to
          stay within <code>tol</code> radially with strictly increasing angular progress along the sweep.
        </p>
        <p>
          A subtle lookahead bug lurks on finely tessellated large-radius curves. Consider an <code>R = 25&nbsp;mm</code>
          arc sampled at <code>2&deg;</code> per chord. After the minimum <code>kMinArcSegments = 3</code> chords, the
          candidate span covers only <code>6&deg;</code> &mdash; well below <code>kMinArcSweepRad = 15&deg;</code> and
          with total sagitta <code>R &minus; |t| &le; 2 &middot; tol</code>. If <code>test_arc_span()</code> returned a
          plain failure, greedy lookahead in <code>find_longest_arc()</code> would give up after three chords and emit
          straight segments all the way around the circle. Geometer separates failure into two distinct outcomes:
          <code>SpanFitStatus::TooShallow</code> (insufficient sweep or sagitta, or estimated radius above
          <code>kMaxArcRadiusMm = 500&nbsp;mm</code>) tells <code>find_longest_arc()</code> to keep advancing forward
          up to <code>kMaxArcLookahead = 128</code> segments so a fine true circle can accumulate enough curvature,
          whereas <code>SpanFitStatus::HardReject</code> signals a real geometric violation and terminates early.
        </p>
        <p>
          Finally, why cap any single circular arc at <code>kMaxArcSweepRad = 150&deg;</code>? Downstream contracts
          store arcs by endpoints and radius (<code>circular_arc_by_radius</code>), so any reader reconstructing the
          circle center must compute the bisector offset <code>h = &radic;(R<sup>2</sup> &minus; (c/2)<sup>2</sup>)</code>.
          Differentiating with respect to <em>R</em> reveals the conditioning factor:
        </p>
        <pre><code>dh / dR  =  R / sqrt(R^2 - (c/2)^2)  =  sec(sweep / 2)</code></pre>
        <p>
          As <code>sweep &rarr; 180&deg;</code>, <code>sec(sweep / 2) &rarr; &infin;</code>: a sub-micron rounding
          change shifts the reconstructed center by millimeters. Capping single arcs at <code>150&deg;</code> holds
          <code>sec(75&deg;) &approx; 3.86</code> everywhere. On a full 360&deg; closed circle, greedy 150&deg;
          consumption alone would leave an awkward 60&deg; (or two-chord straight) tail, so before running greedy
          lookahead on a smooth closed loop &mdash; or whenever fewer than three chords remain at the end of a span
          &mdash; <code>try_balanced_arc_split()</code> tests an even 2-way split (halves) or 3-way split (thirds),
          turning every closed circle into three symmetric <code>120&deg;</code> arcs with zero leftover stubs.
        </p>
      </div>

      <!-- STAGE 5 -->
      <div class="algo-step">
        <h3>5. Pre-Quantization Fitting &amp; <code>FragmentProvenance</code> Face-Pair Separation</h3>
        <p>
          An arc solver is only as clean as the coordinates it sees. Both Fast Vector HLR and Fast Mesh Shadow Outline
          ultimately snap output coordinates to a deterministic decimal grid (<code>1 / scale</code>, typically
          <code>1&nbsp;&mu;m</code> at <code>scale = 1000</code>). Running curve fitting <em>after</em>
          <code>1&nbsp;&mu;m</code> snapping injects <code>&plusmn;0.5&nbsp;&mu;m</code> stair-stepping noise into
          every vertex, rattling local turn angles on shallow curves and shrinking recoverable arc spans.
        </p>
        <p>
          Geometer therefore runs chaining, collinear simplification, and curve fitting in full IEEE-754 double
          precision <em>before</em> output quantization across both projection engines. On the Fast Vector HLR path
          (<code>fast_hlr.cpp</code> &rarr; <code>fast_hlr_reconstruct.cpp</code>),
          <code>reconstruct_collinear_fragments_grouped()</code> first joins exact zero-area collinear fragments
          sharing topology vertices, then buckets the surviving segments by their CAD face provenance tuple
          <code>(category_mask, first_source_face, second_source_face)</code> from <code>FragmentProvenance</code>.
          Because a planar wall edge and its tangent circular fillet belong to different CAD face pairs, they arrive in
          separate buckets inside <code>fit_grouped_projected_segments()</code>; the fitter is topologically prevented
          from ever chaining a flat wall into a neighboring fillet. On the Fast Mesh Shadow Outline path
          (<code>fast_mesh_shadow_outline.cpp</code>), <code>Clipper2</code> already operates at
          <code>10<sup>6</sup></code> scale (<code>1&nbsp;nm</code> internal precision). Rather than rounding the union
          output to <code>1&nbsp;&mu;m</code> segments first, Geometer passes the double-precision
          <code>Clipper2Lib::PathsD</code> rings through a tight <code>5 &times; 10<sup>&minus;5</sup>&nbsp;mm</code>
          (<code>0.05&nbsp;&mu;m</code>) <code>SimplifyPaths()</code> filter to strip straight-wall Steiner points
          without distorting curved fillets, and hands those rings straight to <code>fit_projected_closed_rings()</code>.
        </p>
        <p>
          Once double-precision lines, arcs, and B&eacute;ziers have been fitted across every group or ring,
          <code>stitch_primitives_to_mode_geometry()</code> quantizes all endpoints <code>(a, b)</code> and
          B&eacute;zier control handles <code>(c1, c2)</code> to <code>scale</code> via
          <code>std::round(coord * scale) / scale</code>. Snapping endpoints can stretch a tight minor arc&rsquo;s
          chord slightly past <code>2R</code>, which would turn <code>&radic;(R<sup>2</sup> &minus; (c/2)<sup>2</sup>)</code>
          into <code>NaN</code> downstream. Every quantized arc is therefore re-projected through
          <code>resolve_minor_arc_from_endpoints()</code>, clamping
          <code>clamped_r = max(radius, 0.5 &times; chord &times; 1.0001)</code> so <code>2R &gt; chord</code> holds
          mathematically after snapping (and gracefully emitting a straight line if snapping collapses the chord below
          <code>2 &times; 10<sup>&minus;6</sup>&nbsp;mm</code>). The same 2-pass degree-2 graph walk then stitches all
          quantized primitives back into continuous open and closed <code>ProjectedPath</code> loops &mdash; flipping
          arc <code>clockwise</code> flags or swapping B&eacute;zier handles <code>c1 &harr; c2</code> whenever a
          primitive is traversed in reverse &mdash; while populating the flat <code>segments</code>,
          <code>arcs</code>, and <code>beziers</code> arrays in lockstep.
        </p>
      </div>

      <!-- STAGE 6 -->
      <div class="algo-step">
        <h3>6. Philip Schneider&rsquo;s <em>Graphics Gems</em> (1990) <em>G</em><sup>1</sup> Cubic B&eacute;zier Fitter (<code>curves</code> Mode)</h3>
        <p>
          In top or front orthographic views, circular CAD features project to true circles. Tilt the camera into an
          isometric or oblique view, however, and every cylindrical flange, capacitor rim, and through-bore projects
          onto an <strong>ellipse</strong> whose curvature sweeps continuously from <em>a</em>/<em>b</em><sup>2</sup>
          at the major ends to <em>b</em>/<em>a</em><sup>2</sup> at the minor waist. Running a greedy circular-arc pass
          over an oblique ellipse slices it into a chain of mismatched radii with visible tangent kinks wherever one
          radius gives way to the next.
        </p>

        <aside class="algo-note">
          <p class="algo-note-title">Primer: Cubic B&eacute;zier Curves &amp; <em>G</em><sup>1</sup> Tangent Continuity</p>
          <p>
            A planar cubic B&eacute;zier curve defined by endpoints <em>P</em><sub>0</sub>, <em>P</em><sub>3</sub> and
            control points <em>P</em><sub>1</sub>, <em>P</em><sub>2</sub> blends its four control points through the
            cubic Bernstein polynomials for <em>u</em> &isin; [0, 1]:
          </p>
          <pre><code>B(u) = (1-u)^3 P_0  +  3(1-u)^2 u P_1  +  3(1-u)u^2 P_2  +  u^3 P_3</code></pre>
          <p>
            Because the Bernstein weights are nonnegative and sum identically to 1, the curve never leaves the
            <strong>convex hull</strong> of <code>{P_0, P_1, P_2, P_3}</code>. Its endpoint derivatives are
            <code>B'(0) = 3(P_1 &minus; P_0)</code> and <code>B'(1) = 3(P_3 &minus; P_2)</code>. Writing the handles
            along prescribed unit inward tangents <em>T</em><sub>1</sub> and <em>T</em><sub>2</sub> &mdash;
            <code>P_1 = P_0 + &alpha;_1 T_1</code> and <code>P_2 = P_3 + &alpha;_2 T_2</code> with
            <code>&alpha;_1, &alpha;_2 &gt; 0</code> &mdash; enforces <strong><em>G</em><sup>1</sup> geometric
            tangent continuity</strong> across any join whose opposing unit tangents are collinear, even when the two
            handle lengths &alpha;<sub>1</sub> and &alpha;<sub>2</sub> differ.
          </p>
        </aside>

        <p>
          Geometer&rsquo;s <code>curves</code> mode refuses to approximate true circles with B&eacute;ziers when exact
          circular arcs already fit. Instead, <code>fit_curves_hybrid()</code> partitions each polyline into maximal
          smooth convex sub-spans whose vertices turn consistently in one direction by at most
          <code>kMaxSmoothTurnRad = 30&deg;</code> with adjacent chord ratios within <code>4&times;</code>. On each
          smooth span of at least three chords, Geometer first tests whether an exact circle fits &mdash; either as one
          minor arc via <code>test_arc_span()</code> on open spans, or as a symmetric 2/3-way split via
          <code>try_balanced_arc_split()</code>. Whenever a balanced split succeeds, Geometer checks that its pieces
          agree on one shared radius within
          <code>|r<sub>1</sub> &minus; r<sub>2</sub>| &le; max(0.02 &middot; max(r<sub>1</sub>, r<sub>2</sub>), 2 &middot; tol)</code>.
          On a true circle the radii match and the exact circular arcs stay; on a projected oblique ellipse the radii
          diverge, so Geometer pops those arcs and hands the unbroken smooth span to Philip Schneider&rsquo;s
          <em>Graphics Gems</em> (1990) <em>G</em><sup>1</sup> cubic B&eacute;zier solver.
        </p>
        <p>
          Given chord-length parameter values <em>u<sub>k</sub></em> &isin; [0, 1] and unit inward endpoint tangents
          <em>T</em><sub>1</sub> and <em>T</em><sub>2</sub>, substituting
          <code>P_1 = P_0 + &alpha;_1 T_1</code> and <code>P_2 = P_3 + &alpha;_2 T_2</code> turns the cubic into a
          linear function of the two handle lengths <code>(&alpha;_1, &alpha;_2)</code>. Inside
          <code>solve_schneider_cubic()</code>, minimizing the sum of squared residuals
          &Sigma;&nbsp;||<em>p<sub>k</sub></em> &minus; <em>B</em>(<em>u<sub>k</sub></em>)||<sup>2</sup> produces a
          tiny symmetric 2&times;2 linear system solved directly by Cramer&rsquo;s rule whenever
          <code>|det| &gt; 10<sup>&minus;18</sup></code>:
        </p>
        <pre><code>base_k  = (B_0(u_k) + B_1(u_k)) * P_0  +  (B_2(u_k) + B_3(u_k)) * P_3
A_{1,k} = B_1(u_k) * T_1,    A_{2,k} = B_2(u_k) * T_2,    r_k = p_k - base_k

[ c00  c01 ] [ alpha1 ]   [ x0 ]     c00 = sum(A1 &middot; A1),  c01 = sum(A1 &middot; A2),  c11 = sum(A2 &middot; A2)
[ c01  c11 ] [ alpha2 ] = [ x1 ]     x0  = sum(A1 &middot; r),   x1  = sum(A2 &middot; r)</code></pre>
        <p>
          To prevent self-looping cubics or negative cusps (which arise when <code>det</code> is ill-conditioned on
          nearly flat or noisy spans), Geometer requires both handle lengths to stay inside
          <code>[10<sup>&minus;6</sup> &middot; chord, 1.25 &middot; chord]</code>. Outside that window, it falls back
          to the classic <strong>Wu/Barsky heuristic</strong> (<code>&alpha;_1 = &alpha;_2 = chord / 3</code>&mdash;the
          handle length that spaces a straight cubic&rsquo;s control points evenly at thirds of the chord,
          <code>u = 0, 1/3, 2/3, 1</code>), provided both endpoint tangents still point inward toward the opposite
          endpoint (<code>(P_3 &minus; P_0) &middot; T_1 &gt; 0</code> and
          <code>(P_0 &minus; P_3) &middot; T_2 &gt; 0</code>). Because initial chord-length parameters
          <em>u<sub>k</sub></em> rarely sit at the closest point on the curve to each vertex <em>p<sub>k</sub></em>,
          <code>fit_cubic_recursive()</code> checks whether the worst vertex error lands in the refinable band
          <code>tol &lt; best_err &lt; 8 &middot; tol</code>. When it does, Geometer runs up to three iterations of
          <strong>Newton-Raphson reparameterization</strong>: minimizing squared distance
          <code>D(u) = &frac12;||B(u) &minus; p_k||&sup2;</code> sets its derivative
          <code>f(u) = (B(u) &minus; p_k) &middot; B'(u) = 0</code> (error orthogonal to the curve tangent), and
          differentiating <code>f(u)</code> by the product rule gives
          <code>f'(u) = ||B'(u)||&sup2; + (B(u) &minus; p_k) &middot; B''(u)</code>. One Newton step
          <code>u &minus; f(u)/f'(u)</code> slides every interior parameter toward its perpendicular foot while clamping
          strictly inside <code>(u_next[k&minus;1] + 10<sup>&minus;6</sup>, u[k+1] &minus; 10<sup>&minus;6</sup>)</code>,
          then re-solves <code>(&alpha;_1, &alpha;_2)</code> as long as error improves:
        </p>
        <pre><code>u_next[k] = clamp(
    u[k] - ((B(u[k]) - p_k) &middot; B'(u[k])) / (||B'(u[k])||^2 + (B(u[k]) - p_k) &middot; B''(u[k])),
    u_next[k - 1] + 1e-6,   u[k + 1] - 1e-6
);</code></pre>
        <p>
          Every candidate cubic that meets <code>best_err &le; tol</code> must still clear a bidirectional midpoint
          chord-bulge check verifying that <code>B((u<sub>k</sub> + u<sub>k+1</sub>)/2)</code> stays within
          <code>max_bulge = min(0.05&nbsp;mm, max(tol, 0.25 &times; max_sagitta))</code> of every covered raw chord
          (and within <code>max(max_bulge, 0.35 &times; seg_len)</code> of its chord midpoint). If a single cubic still
          exceeds tolerance and recursion depth is below <code>4</code> (with at least six segments in the span),
          <code>fit_cubic_recursive()</code> splits at the worst-error vertex <code>split_idx</code> (clamped to leave
          at least three chords on each side) and computes a shared <em>G</em><sup>1</sup> unit tangent bisector
          <code>T_mid = norm(u_in + u_out)</code>, passing <code>&minus;T_mid</code> to the left half and
          <code>+T_mid</code> to the right half. Full closed smooth ellipses receive one extra bit of care inside
          <code>fit_smooth_span_with_beziers()</code>: because a closed loop has zero chord between its coincident
          endpoints, Geometer splits it upfront into two symmetric halves at <code>mid = sub_start + span / 2</code>
          with matched wrap-around unit tangents at both seams, ensuring smooth <em>G</em><sup>1</sup> closure all the
          way around the ellipse. Should any pathological span still fail to converge, <code>fit_curves_hybrid()</code>
          falls back cleanly to <code>fit_greedy_arcs_range()</code> and finally to straight lines so no contour is
          ever dropped.
        </p>

        <figure class="diagram">
          <svg viewBox="0 0 920 264" role="img" aria-label="Left: Hybrid curves mode decision flow prioritizing exact circles before Schneider G1 cubic Beziers. Right: Schneider G1 cubic Bezier split on an oblique projected ellipse showing handles and matched split tangents">
            <defs>
              <marker id="c4-arr2" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" class="d-arrow" />
              </marker>
            </defs>
            <!-- Left Panel: Decision Flow -->
            <rect x="16" y="14" width="404" height="236" class="d-box" />
            <text x="34" y="37" class="d-label-accent">HYBRID curves MODE DECISION FLOW</text>

            <rect x="34" y="50" width="236" height="36" class="d-host" />
            <text x="152" y="66" text-anchor="middle" class="d-text">Smooth Convex Sub-Span</text>
            <text x="152" y="80" text-anchor="middle" class="d-sub">turn &le; 30&deg; &middot; chord ratio &le; 4&times;</text>

            <line x1="152" y1="86" x2="152" y2="104" class="d-line" marker-end="url(#c4-arr2)" />

            <rect x="34" y="106" width="236" height="38" class="d-ok-box" />
            <text x="152" y="122" text-anchor="middle" class="d-text">1. Exact Circle Test</text>
            <text x="152" y="137" text-anchor="middle" class="d-sub">single or equal-R 2/3-way split</text>
            <line x1="270" y1="125" x2="306" y2="125" class="d-ok-stroke" stroke-width="1.6" marker-end="url(#c4-arr2)" />
            <text x="312" y="122" class="d-label-ok">True Circle</text>
            <text x="312" y="136" class="d-sub">&rarr; Arc</text>

            <line x1="152" y1="144" x2="152" y2="162" class="d-line" marker-end="url(#c4-arr2)" />
            <text x="160" y="157" class="d-sub">radii diverge (ellipse)</text>

            <rect x="34" y="164" width="236" height="38" class="d-accent-box" />
            <text x="152" y="180" text-anchor="middle" class="d-text">2. Schneider G&sup1; Cubic</text>
            <text x="152" y="195" text-anchor="middle" class="d-sub">2&times;2 LS + 3&times; NR + G&sup1; split</text>
            <line x1="270" y1="183" x2="306" y2="183" class="d-line" marker-end="url(#c4-arr2)" />
            <text x="312" y="180" class="d-label-accent">Smooth Non-Arc</text>
            <text x="312" y="194" class="d-sub">&rarr; B&eacute;zier</text>

            <line x1="152" y1="202" x2="152" y2="215" class="d-line" marker-end="url(#c4-arr2)" />

            <rect x="34" y="217" width="236" height="24" class="d-box-2" />
            <text x="152" y="233" text-anchor="middle" class="d-sub">3. Fallback: Greedy Arcs &rarr; Lines</text>

            <!-- Right Panel: Oblique Ellipse G1 Split -->
            <rect x="436" y="14" width="468" height="236" class="d-box" />
            <text x="454" y="37" class="d-label-accent">SCHNEIDER G&sup1; SPLIT ON AN OBLIQUE ELLIPSE</text>

            <path d="M 506 146 C 506 179 579 206 670 206 C 761 206 834 179 834 146" fill="none" class="d-divider" />
            <path d="M 506 146 C 506 113 579 86 670 86" fill="none" class="d-ok-stroke" stroke-width="2.5" />
            <path d="M 670 86 C 761 86 834 113 834 146" fill="none" class="d-bez-stroke" stroke-width="2.5" />

            <line x1="506" y1="146" x2="506" y2="113" class="d-warn-stroke" stroke-width="1.6" />
            <line x1="670" y1="86" x2="579" y2="86" class="d-warn-stroke" stroke-width="1.6" />
            <line x1="670" y1="86" x2="761" y2="86" class="d-warn-stroke" stroke-width="1.6" />
            <line x1="834" y1="146" x2="834" y2="113" class="d-warn-stroke" stroke-width="1.6" />

            <circle cx="506" cy="146" r="4.5" class="d-accent-dot" />
            <circle cx="834" cy="146" r="4.5" class="d-accent-dot" />
            <circle cx="670" cy="86" r="4.5" class="d-ok-dot" />
            <circle cx="506" cy="113" r="3.5" class="d-warn-dot" />
            <circle cx="579" cy="86" r="3.5" class="d-warn-dot" />
            <circle cx="761" cy="86" r="3.5" class="d-warn-dot" />
            <circle cx="834" cy="113" r="3.5" class="d-warn-dot" />

            <text x="462" y="151" class="d-text">P_0</text>
            <text x="845" y="151" class="d-text">P_3</text>
            <text x="446" y="100" class="d-label-warn">P_1 (+&alpha;_1T_1)</text>
            <text x="894" y="100" text-anchor="end" class="d-label-warn">P_2&prime; (+&alpha;_2T_2)</text>
            <text x="580" y="75" class="d-label-warn">&minus;T_mid</text>
            <text x="720" y="75" class="d-label-warn">+T_mid</text>
            <text x="670" y="62" text-anchor="middle" class="d-label-ok">Worst-error split (G&sup1; matched)</text>
            <text x="670" y="176" text-anchor="middle" class="d-sub">Closed ellipse split at mid = sub_start + span/2</text>
            <text x="454" y="234" class="d-sub">4 cubics represent a 64-chord projected ellipse within 5 &mu;m</text>
          </svg>
          <figcaption>
            Figure 4.3 &mdash; Left: <code>fit_curves_hybrid()</code> preserves true circles as circular arcs and routes
            only non-circular smooth spans to Schneider&rsquo;s <em>G</em><sup>1</sup> cubic solver. Right: splitting a
            projected oblique ellipse with opposing unit tangents <code>&plusmn;T_mid</code> locks <em>G</em><sup>1</sup>
            continuity across every join.
          </figcaption>
        </figure>
      </div>

      <!-- STAGE 7 -->
      <div class="algo-step">
        <h3>7. Even-Odd Ring Nesting &amp; Native SVG Arc Handedness (<code>rings_to_regions</code>, <code>svg_path_from_curve_path</code>)</h3>
        <p>
          Two concise boundary translations finish the journey from internal double-precision primitives to
          renderer-neutral C0 geometry and native SVG strings. On the filled-surface side, surface fusion and
          <code>Clipper2</code> deliver flat bags of non-self-intersecting closed rings &mdash; outer shells, through-holes,
          and islands nested inside holes &mdash; whereas <code>IllustrationRegionC0</code> requires explicit
          <code>{ outer, holes[] }</code> pairs normalized to counter-clockwise outer boundaries and clockwise holes.
          <code>rings_to_regions()</code> first evaluates each ring&rsquo;s bounding box and origin-shifted signed
          shoelace area, <code>0.5 &middot; &Sigma;(p<sub>i</sub> &minus; p<sub>0</sub>) &times; (p<sub>i+1</sub> &minus; p<sub>0</sub>)</code>
          (anchoring the fan at <code>p<sub>0</sub></code> prevents catastrophic cancellation when rings sit far from
          the origin), whose sign identifies winding (<code>&ge; 0</code> is CCW, <code>&lt; 0</code> is CW). For every
          ring, it locates the direct parent as the smallest strictly larger ring whose bounding box encloses
          <code>ring[0]</code> and passes a horizontal ray-casting parity test in <code>point_in_ring()</code>
          (toggling <code>inside</code> whenever an edge passes the half-open straddle test
          <code>(a.y &gt; p.y) != (b.y &gt; p.y)</code>&mdash;which prevents double-counting when the ray grazes a
          shared vertex&mdash;and crosses strictly to the right of <code>p.x</code>). Walking those parent links yields
          each ring&rsquo;s nesting depth <em>d</em>:
          even-depth rings (<code>d % 2 == 0</code>) are normalized to CCW as region <code>outer</code> boundaries, and
          odd-depth rings (<code>d % 2 == 1</code>) are reversed to CW and attached to their direct parent&rsquo;s
          <code>holes</code> array.
        </p>
        <p>
          On the stroked-linework side, <code>svg_path_from_curve_path()</code> serializes each chained C0 path into
          native SVG <code>M</code>, <code>L</code>, <code>A</code>, <code>C</code>, <code>Q</code>, and
          <code>Z</code> commands. Two numerical details keep SVG rendering exact. First, pixel-grid rounding of arc
          endpoints can nudge the scaled chord slightly past <code>2 &middot; round(R &middot; svg_scale)</code>, so
          Geometer clamps <code>scaled_r = max(1.0, ceil(0.5 * svg_chord), js_round(arc.radius * svg_scale))</code>
          before emitting the <code>A</code> command. Second, Geometer&rsquo;s projected view plane is right-handed with
          <code>+Y</code> pointing up, whereas SVG canvas coordinates point <code>+Y</code> downward
          (<code>y_svg = &minus;y_view</code>). Negating <code>y</code> negates numeric sweep angles
          (<code>d&theta;<sub>svg</sub> = &minus;d&theta;<sub>view</sub></code>): a view-plane <code>cw</code> arc
          (<code>d&theta;<sub>view</sub> &lt; 0</code>) becomes a positive-angle sweep
          (<code>d&theta;<sub>svg</sub> &gt; 0</code>, turning from <code>+X</code> toward <code>+Y</code>-down, still
          visually clockwise on screen). Because SVG defines <code>sweep-flag = 1</code> as that positive-angle
          direction, view-plane <code>cw</code> maps directly to <code>sweep-flag = 1</code> and <code>ccw</code> maps
          to <code>sweep-flag = 0</code>:
        </p>
        <pre><code>// View plane (+Y up) -&gt; SVG canvas (+Y down) reflection across the X-axis:
large_flag = arc.major_arc ? "1" : "0";                  // always "0" for fitted minor arcs
sweep_flag = (arc.direction == "cw") ? "1" : "0";        // view CW =&gt; 1, view CCW =&gt; 0
d += "A" + r + " " + r + " 0 " + large_flag + " " + sweep_flag + " " + nx + " " + ny;</code></pre>
        <p>
          The result is a single geometry pipeline whose output stays bit-identical across C++, Rust, Python, and
          WASM &mdash; emitting native circular arcs and <em>G</em><sup>1</sup> cubic B&eacute;ziers that render
          crisply in browsers while lowering cleanly to manufacturing formats without ad-hoc post-processing.
        </p>
      </div>
    </section>

    <section class="section" aria-labelledby="refs-ch4-heading">
      <div class="section-head">
        <h2 id="refs-ch4-heading">References &amp; Further Reading</h2>
        <span class="badge">Primary papers, textbooks &amp; W3C standards</span>
      </div>
      <ol class="ref-list">
        <li>
          <span class="ref-cite">Urs Ramer (1972) &amp; David H. Douglas and Thomas K. Peucker (1973). &ldquo;An Iterative Procedure for the Polygonal Approximation of Plane Curves,&rdquo; <em>Computer Graphics and Image Processing</em>, Vol. 1, No. 3; and &ldquo;Algorithms for the Reduction of the Number of Points Required to Represent a Digitized Line or Its Caricature,&rdquo; <em>The Canadian Cartographer</em>, Vol. 10, No. 2.</span>
          <p class="ref-note">
            Introduces global recursive polyline simplification (RDP), clarifying both why checking every interior vertex prevents the quadratic sagitta drift of greedy local tests and why <code>collapse_collinear()</code> enforces a stricter <code>0.1 &mu;m</code> exact-span band so straight-wall tangent vertices remain pinned before arc recovery.
          </p>
        </li>
        <li>
          <span class="ref-cite">Nikolai Chernov (2010). <em>Circular and Linear Regression: Fitting Circles and Lines by Least Squares</em>. Chapman &amp; Hall / CRC.</span>
          <p class="ref-note">
            Compares algebraic circle estimators (K&aring;sa, Pratt 1987, Taubin 1991) against geometric Gauss-Newton radial-error minimization, explaining why algebraic fits weight errors by <code>2R</code> and why an inverse-curvature initializer avoids blow-up as an arc approaches a straight line.
          </p>
        </li>
        <li>
          <span class="ref-cite">Jorge Nocedal and Stephen J. Wright (2006). <em>Numerical Optimization</em> (2nd ed.). Springer.</span>
          <p class="ref-note">
            Chapter 10 derives the Gauss-Newton step from first-order residual linearization and analyzes trust-region step clamping&mdash;the exact calculus behind <code>test_arc_span()</code>&rsquo;s scalar Jacobian <code>g_k = de_k / dt</code> and clamped 1D polish.
          </p>
        </li>
        <li>
          <span class="ref-cite">Philip J. Schneider (1990). &ldquo;An Algorithm for Automatically Fitting Digitized Curves.&rdquo; In Andrew S. Glassner (ed.), <em>Graphics Gems</em>, Academic Press.</span>
          <p class="ref-note">
            Presents the exact <em>G</em><sup>1</sup> cubic B&eacute;zier solver implemented in <code>solve_schneider_cubic()</code> and <code>fit_cubic_recursive()</code>: the 2&times;2 handle-length least-squares system, the Wu/Barsky <code>chord / 3</code> fallback, Newton-Raphson closest-point reparameterization, and recursive splitting at the worst-error vertex.
          </p>
        </li>
        <li>
          <span class="ref-cite">Gerald E. Farin (2002). <em>Curves and Surfaces for CAGD: A Practical Guide</em> (5th ed.). Morgan Kaufmann.</span>
          <p class="ref-note">
            Derives Bernstein basis identities, the convex-hull property, endpoint derivative formulas <code>B'(0) = 3(P_1 &minus; P_0)</code>, and <em>G</em><sup>1</sup> geometric tangent continuity across spliced cubics&mdash;showing why opposing unit bisectors <code>&plusmn;T_mid</code> join split ellipse segments without kinks.
          </p>
        </li>
        <li>
          <span class="ref-cite">Kai Hormann and Alexander Agathos (2001). &ldquo;The Point in Polygon Problem for Arbitrary Polygons.&rdquo; <em>Computational Geometry: Theory and Applications</em>, Vol. 20, No. 3.</span>
          <p class="ref-note">
            Analyzes horizontal ray-casting parity (as in W. Randolph Franklin&rsquo;s PNPOLY) and winding-number containment on arbitrary polygons, proving why the half-open edge straddle test <code>(a.y &gt; p.y) != (b.y &gt; p.y)</code> handles ray-vertex grazing without double-counting inside <code>point_in_ring()</code>.
          </p>
        </li>
        <li>
          <span class="ref-cite">W3C (2018). <em>Scalable Vector Graphics (SVG) 2 &mdash; Elliptical Arc Implementation Notes</em>. <a href="https://www.w3.org/TR/SVG2/implnote.html#ArcImplementationNotes" target="_blank" rel="noopener noreferrer">w3.org/TR/SVG2/implnote.html#ArcImplementationNotes</a></span>
          <p class="ref-note">
            Specifies endpoint-to-center arc conversion, uniform radius scaling whenever <code>2R &lt; chord</code>, and the Y-down <code>large-arc-flag</code> / <code>sweep-flag</code> sign convention that maps Geometer&rsquo;s right-handed view-plane <code>cw</code> arcs directly to SVG <code>sweep-flag = 1</code>.
          </p>
        </li>
      </ol>
    </section>

    <section class="section">
      <div class="pager">
        <a class="btn" href="toon-illustration.html">&larr; Chapter 3: Toon Shading &amp; Fusion</a>
        <a class="btn btn-primary" href="planar-geometry.html">Next: Chapter 5 &mdash; Planar &amp; Triangulation &rarr;</a>
      </div>
    </section>`,
  });
}
