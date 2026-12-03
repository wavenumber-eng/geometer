// @ts-check

import { modelOptions, pageShell } from "./pages-algo-shell.mjs";

export function renderShadowOutlinePage(catalogDigest) {
  return pageShell({
    title: "Fast Mesh Shadow Outline",
    description:
      "C++ implementation deep dive into Geometer's fast_mesh_shadow_outline.cpp: per-face directed-edge cancellation, O(N log N) dual-Fenwick pair guard, and Clipper2 NonZero union.",
    activeSlug: "shadow",
    catalogDigest,
    content: `    <section class="hero">
      <p class="eyebrow">Chapter 01 &middot; src/cpp/lib/fast_mesh_shadow_outline.cpp</p>
      <h1>Fast Mesh Shadow Outline</h1>
      <p class="lede">
        Technical drawings rely on a bold, unbroken silhouette around each solid body and its through-holes.
        Instead of performing expensive 3D Boolean unions in OCCT, <code>fast_mesh_shadow_outline_geometry()</code>
        computes the exact 2D projected union directly from the indexed surface mesh using per-face topological
        cancellation, a sweep-line Fenwick budget guard, and <code>Clipper2</code>.
      </p>
    </section>

    <section class="section" aria-labelledby="shadow-lab-heading">
      <div class="section-head">
        <h2 id="shadow-lab-heading">Interactive Shadow Outline Visualizer</h2>
        <span class="badge">Toggle per-face loops vs. final Clipper2 union boundary</span>
      </div>
      <div class="viz-shell" data-geometer-viz data-viz-preset="shadow" data-viz-model="bracket">
        <div class="viz-toolbar">
          <div class="viz-group">
            <button type="button" class="viz-btn" data-ctrl="stage" data-value="wireframe">Projected Triangles</button>
            <button type="button" class="viz-btn is-active" data-ctrl="stage" data-value="shadow">Shadow Outline</button>
            <button type="button" class="viz-btn" data-ctrl="stage" data-value="illustration">Composed Overlay</button>
          </div>
          <div class="viz-group">
            <label class="viz-select">Model
              <select data-ctrl="model">
                ${modelOptions("bracket")}
              </select>
            </label>
            <button type="button" class="viz-btn is-active" data-ctrl="play">Pause</button>
            <button type="button" class="viz-btn" data-ctrl="view" data-value="top">Top (See Bore)</button>
            <button type="button" class="viz-btn" data-ctrl="view" data-value="iso">Iso</button>
          </div>
        </div>
        <div class="viz-stage">
          <canvas aria-label="Interactive Mesh Shadow Outline demonstration"></canvas>
        </div>
        <div class="viz-controls">
          <label class="viz-check"><input type="checkbox" data-ctrl="face-loops"> Overlay per-face loops (<code>patch_paths</code>, amber)</label>
          <label class="viz-check"><input type="checkbox" data-ctrl="clip-toggle"> B0 Half-Space Clip</label>
          <label class="viz-range">Clip Z <input type="range" min="-0.75" max="0.90" step="0.05" value="0.25" data-ctrl="clip-z"> <span data-readout="clip">0.25 mm</span></label>
        </div>
        <div class="viz-statusbar">
          <span data-role="stats">Computing projected outline…</span>
          <span class="viz-hint">Switch to Top view to watch the circular through-bore hole appear cleanly inside the shadow</span>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="shadow-steps-heading">
      <div class="section-head">
        <h2 id="shadow-steps-heading">Stage-by-Stage C++ Walkthrough</h2>
        <span class="badge">fast_mesh_shadow_outline.cpp (657 lines)</span>
      </div>

      <div class="algo-step">
        <h3>1. Orthonormal View Basis &amp; Sliver Rejection</h3>
        <p>
          An orthographic silhouette begins by constructing a right-handed 2D image plane perpendicular to the viewing
          ray. Given the caller's <code>direction</code> and <code>up</code> vectors, <code>make_view_basis()</code>
          applies Gram-Schmidt orthonormalization to produce three mutually perpendicular unit axes
          <code>(x, y, z)</code>, rejecting degenerate inputs whose norm falls at or below <code>1e-15</code>. Each 3D
          vertex <code>v</code> projects onto this plane as
          <code>Clipper2Lib::PointD(dot(v, x), dot(v, y))</code> and is immediately range-checked against
          <code>INT64_MAX * 0.25 / 1e6</code> so that Clipper2's fixed-point integer grid (<code>precision = 6</code>,
          or <code>1,000,000</code> units per millimeter) can never overflow.
        </p>
        <aside class="algo-note">
          <p class="algo-note-title">How Gram-Schmidt Orthonormalization Works</p>
          <p>
            Callers rarely supply an <code>up</code> vector that is already perpendicular to the view direction — an
            isometric view, for instance, looks downward at 35.26&deg; while still passing world <code>(0, 0, 1)</code>
            as <code>up</code>. Gram-Schmidt turns any non-collinear pair into a rigid orthonormal frame in three lines
            of vector arithmetic. First it normalizes the view axis, <code>z = direction / |direction|</code>. Next it
            subtracts out the shadow of <code>up</code> along <code>z</code> and normalizes the remainder,
            <code>y = norm(up &minus; dot(up, z) &middot; z)</code>, guaranteeing <code>dot(y, z) = 0</code>. Finally,
            <code>x = norm(cross(y, z))</code> completes a right-handed basis whose dot products preserve exact lengths
            and angles in the view plane.
          </p>
        </aside>
        <p>
          Before any triangle enters the Boolean pipeline, Geometer filters out edge-on slivers that would inject
          numerical noise into planar intersections. For each triangle it computes twice the signed 2D area,
          <code>area = signed_area2(a, b, c)</code>, alongside its longest projected edge <code>L_max</code>. Because
          <code>|area| / L_max</code> is literally the triangle's projected altitude perpendicular to its longest side,
          testing <code>L_max &le; projected_tolerance</code> or
          <code>|area| &le; projected_tolerance * L_max</code> catches every needle-thin grazing face in one multiply.
          Rejected triangles receive <code>signs[i] = 0</code> and are skipped; surviving triangles record
          <code>signs[i] = +1</code> (counter-clockwise) or <code>-1</code> (clockwise).
        </p>
      </div>

      <div class="algo-step">
        <h3>2. Fast Path: Per-Face Directed-Edge Cancellation (<code>patch_paths</code>)</h3>
        <p>
          A single tessellated planar CAD face — say, a flat mounting flange pierced by four bolt holes — often breaks
          into hundreds of triangles. Handing raw triangles straight to a 2D polygon union solver forces its sweep line
          to discover and discard every internal triangulation diagonal. To skip that wasted work,
          <code>patch_paths()</code> groups surviving triangles by <code>source_face</code>, flips any clockwise
          triangle (<code>signs[i] &lt; 0</code>) so every triangle in the face winds counter-clockwise, and inserts
          each directed edge <code>(start &rarr; end)</code> into a sorted
          <code>std::map&lt;FaceEdgeKey, DirectedEdge&gt;</code> keyed by
          <code>(source_face, min(u, v), max(u, v))</code>:
        </p>
        <pre><code>// Interior diagonals appear twice with opposite orientation and cancel out:
if (found-&gt;second.start == directed.end &amp;&amp; found-&gt;second.end == directed.start) {
    face_boundaries.erase(found);
}</code></pre>
        <aside class="algo-note">
          <p class="algo-note-title">Why Directed-Edge Cancellation Works (Discrete Green's / Stokes' Theorem)</p>
          <p>
            Imagine walking counter-clockwise around every triangle in a flat tiled patch. Whenever two triangles share
            an interior diagonal <code>(u, v)</code>, the triangle on one side traverses <code>u &rarr; v</code> while
            its neighbor traverses <code>v &rarr; u</code>. Summing the oriented boundaries cancels every shared
            interior edge to zero — the discrete counterpart of Green's theorem in the plane — leaving only unpaired
            edges on the true face perimeter: counter-clockwise outer contours and clockwise interior holes.
          </p>
        </aside>
        <p>
          Once all interior diagonals vanish, <code>patch_paths()</code> verifies that every surviving
          <code>(source_face, vertex)</code> has in-degree 1 and out-degree 1, then follows the unique outgoing edge
          from each unvisited boundary to trace closed polygon rings (<code>&ge; 3</code> vertices) into
          <code>patch_loops</code>. Curved or folded faces can occasionally project onto themselves, producing
          same-direction duplicate edges or pinch vertices of degree &ge; 2; whenever that happens,
          <code>patch_paths()</code> returns <code>false</code> and
          <code>fast_mesh_shadow_outline_geometry()</code> falls back to <code>union_triangle_faces()</code>, which
          unions triangles one <code>source_face</code> at a time through Clipper2.
        </p>

        <figure class="diagram">
          <svg viewBox="0 0 920 220" role="img" aria-label="Per-face directed edge cancellation turning six CCW triangles into one closed loop before Clipper2 union">
            <defs>
              <marker id="sh-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" class="d-arrow" />
              </marker>
            </defs>
            <!-- Left box: triangulated face -->
            <rect x="20" y="16" width="260" height="186" class="d-box" />
            <text x="150" y="38" text-anchor="middle" class="d-label-accent">INPUT FACE (6 TRIANGLES)</text>
            <polygon points="56,66 244,66 244,174 56,174" class="d-host" />
            <line x1="56" y1="66" x2="150" y2="120" class="d-divider" />
            <line x1="244" y1="66" x2="150" y2="120" class="d-divider" />
            <line x1="244" y1="174" x2="150" y2="120" class="d-divider" />
            <line x1="56" y1="174" x2="150" y2="120" class="d-divider" />
            <line x1="150" y1="66" x2="150" y2="120" class="d-divider" />
            <line x1="150" y1="174" x2="150" y2="120" class="d-divider" />
            <text x="150" y="194" text-anchor="middle" class="d-sub">All oriented CCW (sign &gt; 0)</text>

            <line x1="286" y1="109" x2="324" y2="109" class="d-line" marker-end="url(#sh-arr)" />

            <!-- Middle box: cancellation -->
            <rect x="330" y="16" width="260" height="186" class="d-box" />
            <text x="460" y="38" text-anchor="middle" class="d-label-warn">HALF-EDGE CANCELLATION</text>
            <polygon points="366,66 554,66 554,174 366,174" class="d-band" />
            <line x1="366" y1="66" x2="554" y2="66" class="d-line" />
            <line x1="554" y1="66" x2="554" y2="174" class="d-line" />
            <line x1="554" y1="174" x2="366" y2="174" class="d-line" />
            <line x1="366" y1="174" x2="366" y2="66" class="d-line" />
            <line x1="406" y1="90" x2="514" y2="150" class="d-warn-stroke" stroke-dasharray="4 4" />
            <text x="460" y="114" text-anchor="middle" class="d-text">(u&rarr;v) + (v&rarr;u) = 0</text>
            <text x="460" y="136" text-anchor="middle" class="d-sub">Interior edges erased</text>
            <text x="460" y="194" text-anchor="middle" class="d-sub">O(E log E) FaceEdgeKey map</text>

            <line x1="596" y1="109" x2="634" y2="109" class="d-line" marker-end="url(#sh-arr)" />

            <!-- Right box: Clipper2 union -->
            <rect x="640" y="16" width="260" height="186" class="d-ok-box" />
            <text x="770" y="38" text-anchor="middle" class="d-label-ok">CLIPPER2 NONZERO UNION</text>
            <path d="M 678,70 L 826,70 L 826,112 L 866,112 L 866,172 L 678,172 Z" class="d-accent-box" />
            <circle cx="742" cy="126" r="22" class="d-box" />
            <text x="770" y="194" text-anchor="middle" class="d-sub">Outer contour + interior hole</text>
          </svg>
          <figcaption>
            Figure 1.1 — <code>patch_paths()</code> eliminates internal face triangulation edges before Clipper2 runs, cutting input segment count sharply on planar CAD faces while preserving through-holes.
          </figcaption>
        </figure>
      </div>

      <div class="algo-step">
        <h3>3. <em>O(N log N)</em> Sweep-Line + Dual Fenwick Tree Budget Guard (<code>charge_union_pairs</code>)</h3>
        <p>
          Planar polygon union can trigger <em>O(N&sup2;)</em> segment intersections on pathological stacked or
          self-overlapping meshes. Before Clipper2 allocates any intersection structures,
          <code>charge_union_pairs()</code> measures the exact number of overlapping 2D segment bounding boxes in
          <em>O(N log N)</em> time and <em>O(N)</em> memory. It converts every non-zero-length polygon edge into an
          axis-aligned box <code>[min_x, max_x] &times; [min_y, max_y]</code>, sorts those boxes by
          <code>(min_x, max_x)</code>, and coordinate-compresses all <code>2N</code> Y endpoints into dense integer
          ranks <code>[min_y_rank, max_y_rank]</code> via <code>std::sort</code>, <code>std::unique</code>, and
          <code>std::lower_bound</code>.
        </p>
        <p>
          A vertical sweep line then marches left-to-right across each segment's <code>min_x</code>. A min-heap
          (<code>active_by_max_x</code>) expires every previously inserted segment whose
          <code>max_x &lt; current.min_x</code>, so the active set always contains the exact subset of earlier segments
          overlapping <code>current</code> along X. To count how many of those active segments also overlap
          <code>current</code> along Y without scanning them linearly, Geometer maintains two Binary Indexed Trees —
          <code>FenwickCounts active_min_y</code> and <code>active_max_y</code> — and subtracts two <em>O(log N)</em>
          prefix sums. If the running pair total ever exceeds <code>options.limits.max_candidate_pairs</code>, the call
          fails closed immediately with status code <code>6</code> before Clipper2 runs.
        </p>
        <aside class="algo-note">
          <p class="algo-note-title">How the Fenwick Tree &amp; Dual Prefix-Sum Formula Work</p>
          <p>
            A <strong>Fenwick tree (Binary Indexed Tree)</strong> stores partial frequency sums in a flat array
            <code>tree_[1..M]</code> where entry <code>i</code> aggregates a power-of-two range ending at
            <code>i</code> whose length is <code>i &amp; (~i + 1)</code> (the lowest set bit of <code>i</code>).
            Incrementing or decrementing a single Y-rank visits at most <code>&lceil;log<sub>2</sub> M&rceil;</code>
            cells via <code>index += index &amp; (~index + 1)</code>, and <code>prefix_sum(k)</code> totals ranks
            <code>0 .. k&minus;1</code> by stripping lowest bits via <code>count &amp;= count &minus; 1</code>.
          </p>
          <p>
            Why does subtracting two prefix sums yield the exact count of overlapping active Y-intervals? Two closed
            intervals <code>[a_min, a_max]</code> (active) and <code>[c_min, c_max]</code> (current) overlap if and only
            if <code>a_min &le; c_max</code> <em>and</em> <code>a_max &ge; c_min</code>. Look at every active segment
            satisfying the first inequality (<code>a_min &le; c_max</code>): the only ones in that group that miss
            <code>current</code> lie completely below <code>c_min</code>, meaning <code>a_max &lt; c_min</code>. Because
            <code>a_max &lt; c_min</code> automatically implies <code>a_min &le; a_max &lt; c_min &le; c_max</code>, the
            non-overlapping segments form a strict subset of the first set. Subtracting their counts gives an exact
            identity with zero over- or under-counting:
          </p>
          <pre><code>#{active : a_min &le; c_max AND a_max &ge; c_min}
  = #{active : a_min &le; c_max} &minus; #{active : a_max &lt; c_min}
  = active_min_y.prefix_sum(max_y_rank + 1) &minus; active_max_y.prefix_sum(min_y_rank)</code></pre>
        </aside>

        <figure class="diagram">
          <svg viewBox="0 0 920 210" role="img" aria-label="Sweep-line X interval expiration with min-heap and dual Fenwick trees counting overlapping Y ranges">
            <rect x="20" y="16" width="540" height="178" class="d-box" />
            <text x="36" y="38" class="d-label-accent">2D X-SWEEP OVER SEGMENT BOUNDING BOXES</text>
            <!-- Expired box -->
            <rect x="46" y="64" width="90" height="40" class="d-band" stroke-dasharray="4 3" />
            <text x="91" y="88" text-anchor="middle" class="d-sub">expired</text>
            <!-- Active boxes -->
            <rect x="150" y="62" width="180" height="32" class="d-host" />
            <text x="240" y="82" text-anchor="middle" class="d-text">active A (overlaps Y)</text>
            <rect x="172" y="142" width="150" height="32" class="d-box-2" />
            <text x="247" y="162" text-anchor="middle" class="d-sub">active B (below min_y)</text>
            <!-- Sweep line & current segment -->
            <line x1="286" y1="46" x2="286" y2="184" class="d-warn-stroke" stroke-width="2" />
            <rect x="286" y="82" width="142" height="48" class="d-accent-box" />
            <text x="357" y="110" text-anchor="middle" class="d-title">current seg</text>
            <text x="294" y="54" class="d-label-warn">x = current.min_x</text>

            <!-- Right panel: Fenwick formula -->
            <rect x="580" y="16" width="320" height="178" class="d-box-2" />
            <text x="598" y="40" class="d-label-ok">DUAL FENWICK QUERY · O(log N)</text>
            <text x="598" y="68" class="d-text">1. Pop active_by_max_x &lt; min_x</text>
            <text x="598" y="92" class="d-text">2. A = active_min_y.sum(max_y+1)</text>
            <text x="598" y="116" class="d-text">3. B = active_max_y.sum(min_y)</text>
            <text x="598" y="142" class="d-title">overlaps = A - B</text>
            <text x="598" y="170" class="d-sub">Fail closed (code 6) if &gt; budget</text>
          </svg>
          <figcaption>
            Figure 1.2 — <code>charge_union_pairs()</code> computes the exact 2D bounding-box intersection pair count in <em>O(N log N)</em> time before invoking Clipper2.
          </figcaption>
        </figure>
      </div>

      <div class="algo-step">
        <h3>4. Vatti / Clipper2 NonZero Union, Curve-Fitting Hand-Off &amp; Integer Grid Snap</h3>
        <p>
          With the complexity budget cleared, <code>fast_mesh_shadow_outline_geometry()</code> invokes
          <code>union_paths()</code> — running <code>Clipper2Lib::ClipperD(6)</code> with
          <code>ClipType::Union</code> and <code>FillRule::NonZero</code> — over the canceled face patches (or per-face
          fallback unions), followed by a second normalizing <code>union_paths()</code> pass so touching rings coalesce
          into simple, non-overlapping contours.
        </p>
        <aside class="algo-note">
          <p class="algo-note-title">How Vatti's Scanbeam &amp; NonZero Winding Union Work</p>
          <p>
            <code>Clipper2</code> implements Bala Vatti's 1992 scanbeam algorithm in exact 64-bit integer arithmetic.
            Each input ring is first broken at local Y-minima into monotonic left and right edge chains. A horizontal
            sweep steps across distinct Y-coordinates ("scanbeams"), maintaining an Active Edge List (AEL) sorted left
            to right. Whenever two active edges cross within a beam, Vatti emits an intersection vertex, swaps their AEL
            order, and tracks each region's signed winding count (+1 crossing an upward CCW edge, &minus;1 crossing a
            downward CW edge). Under <code>FillRule::NonZero</code>, every region with winding count &ne; 0 lies inside
            the union: stacked front and back faces accumulate winding (+2, +3, &hellip;) and merge cleanly into one
            outer silhouette, whereas an unobstructed through-hole stays at winding 0 and emerges as an oriented
            interior cutout.
          </p>
        </aside>
        <p>
          Final emission branches cleanly depending on whether <code>c0</code> curve chaining/fitting is requested. When
          <code>options.chain_paths || options.fit_arcs || options.fit_beziers</code> is active, Geometer applies a
          tight <code>5.0e-5</code> mm (<code>0.05 &mu;m</code>) pass of
          <code>Clipper2Lib::SimplifyPaths(solution, 5.0e-5, false)</code> to remove collinear Steiner points inserted
          by Clipper2 along straight walls without disturbing curved fillets, then forwards those
          <strong>pre-quantized double-precision closed rings</strong> straight into
          <code>illustration_detail::fit_projected_closed_rings()</code>. Fitting circular arcs and cubic B&eacute;ziers
          <em>before</em> integer grid snapping keeps quantization stair-stepping out of curvature and tangent
          estimates. Otherwise, on the plain segment path, <code>SimplifyPaths()</code> simplifies at
          <code>1.0 / scale</code> and <code>add_path_segments()</code> snaps every vertex via
          <code>std::llround(value * scale)</code> (guarded by <code>INT64_MAX * 0.5</code>), drops zero-length edges,
          enforces <code>options.limits.max_output_segments</code> (status code <code>7</code>), and emits deterministic
          <code>ProjectedSegment</code>s.
        </p>
      </div>
    </section>

    <section class="section" aria-labelledby="refs-ch1-heading">
      <div class="section-head">
        <h2 id="refs-ch1-heading">References &amp; Further Reading</h2>
        <span class="badge">Primary papers, textbooks &amp; libraries</span>
      </div>
      <ol class="ref-list">
        <li>
          <span class="ref-cite">Bala R. Vatti (1992). &ldquo;A Generic Solution to Polygon Clipping.&rdquo; <em>Communications of the ACM</em>, Vol. 35, No. 7.</span>
          <p class="ref-note">
            Introduces the horizontal scanbeam sweep that breaks arbitrary concave, holed, or self-intersecting polygons into monotonic edge chains at local Y-minima, resolving crossings and winding parity in a single bottom-to-top pass.
          </p>
        </li>
        <li>
          <span class="ref-cite">Angus Johnson. <em>Clipper2: Polygon Clipping and Offsetting Library</em> (C++ / C# / Delphi). <a href="https://github.com/AngusJohnson/Clipper2" target="_blank" rel="noopener noreferrer">github.com/AngusJohnson/Clipper2</a></span>
          <p class="ref-note">
            Production 64-bit integer implementation of Vatti&rsquo;s scanbeam solver used directly by <code>fast_mesh_shadow_outline.cpp</code>; reading its engine shows how scaled integer coordinates eliminate floating-point intersection cracks and how <code>FillRule::NonZero</code> separates stacked faces from interior through-holes.
          </p>
        </li>
        <li>
          <span class="ref-cite">Peter M. Fenwick (1994). &ldquo;A New Data Structure for Cumulative Frequency Tables.&rdquo; <em>Software: Practice and Experience</em>, Vol. 24, No. 3.</span>
          <p class="ref-note">
            Derives the Binary Indexed Tree from the binary representation of array indices, showing why isolating the lowest set bit (<code>i &amp; -i</code>) gives <em>O</em>(log <em>N</em>) point updates and prefix sums in one flat array&mdash;the exact structure powering <code>charge_union_pairs()</code>&rsquo;s dual Y-interval counter.
          </p>
        </li>
        <li>
          <span class="ref-cite">Mark de Berg, Otfried Cheong, Marc van Kreveld, and Mark Overmars (2008). <em>Computational Geometry: Algorithms and Applications</em> (3rd ed.). Springer.</span>
          <p class="ref-note">
            Chapter 2 develops plane-sweep segment intersection and doubly-connected edge list overlays, while Chapter 10 covers interval trees for axis-aligned overlap queries&mdash;explaining how an X-sweep plus a 1D range structure counts <em>O</em>(<em>N</em>&sup2;) candidate box overlaps in <em>O</em>(<em>N</em> log <em>N</em>) time.
          </p>
        </li>
        <li>
          <span class="ref-cite">Gene H. Golub and Charles F. Van Loan (2013). <em>Matrix Computations</em> (4th ed.). Johns Hopkins University Press.</span>
          <p class="ref-note">
            Section 5.2 analyzes classical versus modified Gram-Schmidt orthogonalization and shows how near-collinear inputs lose orthogonality in finite precision, motivating the <code>1e-15</code> degeneracy guard in <code>make_view_basis()</code>.
          </p>
        </li>
        <li>
          <span class="ref-cite">Keenan Crane. <em>Discrete Differential Geometry: An Applied Introduction</em>. Carnegie Mellon University. <a href="https://www.cs.cmu.edu/~kmcrane/Projects/DDG/" target="_blank" rel="noopener noreferrer">cs.cmu.edu/~kmcrane/Projects/DDG</a></span>
          <p class="ref-note">
            Builds simplicial complexes, oriented chains, and the discrete boundary operator from first principles, making clear why summing coherently oriented triangles cancels every shared interior diagonal (<code>u &rarr; v</code> against <code>v &rarr; u</code>) to leave only outer perimeters and clockwise holes&mdash;the discrete Stokes identity behind <code>patch_paths()</code>.
          </p>
        </li>
      </ol>
    </section>

    <section class="section">
      <div class="pager">
        <a class="btn" href="index.html">&larr; Pipeline Lab</a>
        <a class="btn btn-primary" href="fast-hlr.html">Next: Chapter 2 — Fast Vector HLR &rarr;</a>
      </div>
    </section>`,
  });
}

export function renderFastHlrPage(catalogDigest, demos) {
  return pageShell({
    title: "Fast Vector HLR",
    description:
      "C++ implementation deep dive into Geometer's fast_hlr.cpp, fast_hlr_seams.cpp, and fast_hlr_reconstruct.cpp: 27-cell welding, silhouette/crease classification, 2D triangle clipping, 1D depth splitting, 3-probe coplanar seam suppression, and exact collinear reconstruction.",
    activeSlug: "hlr",
    catalogDigest,
    content: `    <section class="hero">
      <p class="eyebrow">Chapter 02 &middot; src/cpp/lib/fast_hlr.cpp &middot; fast_hlr_seams.cpp &middot; fast_hlr_reconstruct.cpp</p>
      <h1>Fast Vector HLR (Hidden-Line Removal)</h1>
      <p class="lede">
        OCCT's exact analytic HLR produces B-Rep curves, but it can take seconds to minutes on dense mechanical
        STEP assemblies and hits browser WASM memory limits quickly. Geometer's <strong>Fast Vector HLR</strong>
        operates directly on indexed triangles using 1D interval algebra, emitting visibility-split vector segments
        tagged with source-face IDs and zero OCCT HLR calls.
      </p>
      <div class="demo-strip">
        <p><strong>Try it on your own STEP files:</strong> Geometer&rsquo;s compiled OCCT browser WebAssembly <strong>HLR Lab</strong> runs this exact C++ engine client-side in a Web Worker.</p>
        <a class="btn btn-primary" href="${demos.hlrHref}">${demos.withWasmDemos ? "Launch Live HLR Lab &#8599;" : "WASM HLR Lab Guide &rarr;"}</a>
      </div>
    </section>

    <section class="section" aria-labelledby="hlr-lab-heading">
      <div class="section-head">
        <h2 id="hlr-lab-heading">Interactive Fast Vector HLR Lab</h2>
        <span class="badge">Adjust crease threshold, edge categories &amp; dashed hidden lines</span>
      </div>
      <div class="viz-shell" data-geometer-viz data-viz-preset="hlr" data-viz-model="msop8">
        <div class="viz-toolbar">
          <div class="viz-group">
            <button type="button" class="viz-btn is-active" data-ctrl="stage" data-value="hlr">Fast HLR Lines</button>
            <button type="button" class="viz-btn" data-ctrl="stage" data-value="wireframe">All Mesh Edges</button>
            <button type="button" class="viz-btn" data-ctrl="stage" data-value="illustration">Composed w/ Toon</button>
          </div>
          <div class="viz-group">
            <label class="viz-select">Model
              <select data-ctrl="model">
                ${modelOptions("msop8")}
              </select>
            </label>
            <button type="button" class="viz-btn is-active" data-ctrl="play">Pause</button>
            <button type="button" class="viz-btn" data-ctrl="view" data-value="iso">Iso</button>
            <button type="button" class="viz-btn" data-ctrl="view" data-value="front">Front</button>
            <button type="button" class="viz-btn" data-ctrl="view" data-value="top">Top</button>
          </div>
        </div>
        <div class="viz-stage">
          <canvas aria-label="Interactive Fast Vector HLR demonstration"></canvas>
        </div>
        <div class="viz-controls">
          <label class="viz-range">Crease Angle <input type="range" min="5" max="85" step="1" value="28" data-ctrl="crease"> <span data-readout="crease">28°</span></label>
          <label class="viz-check"><input type="checkbox" checked data-ctrl="hidden"> Show hidden intervals (dashed)</label>
          <label class="viz-check"><input type="checkbox" checked data-ctrl="categories"> Color categories (<span class="legend-sil">Silhouette</span> / <span class="legend-cr">Crease</span> / <span class="legend-bnd">Boundary</span>)</label>
          <label class="viz-check"><input type="checkbox" data-ctrl="clip-toggle"> B0 Clip (adds pink cut boundaries)</label>
          <label class="viz-range">Clip Z <input type="range" min="-0.75" max="0.90" step="0.05" value="0.25" data-ctrl="clip-z"> <span data-readout="clip">0.25 mm</span></label>
        </div>
        <div class="viz-statusbar">
          <span data-role="stats">Running Fast HLR…</span>
          <span class="viz-hint">Enable B0 Clip to watch newly cut open mesh edges automatically classified as Boundaries</span>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="hlr-steps-heading">
      <div class="section-head">
        <h2 id="hlr-steps-heading">Stage-by-Stage C++ Walkthrough</h2>
        <span class="badge">fast_hlr.cpp (1,154 lines) + seams (173) + reconstruct (347)</span>
      </div>

      <div class="algo-step">
        <h3>1. Hash-Order-Independent 27-Cell Vertex Welding &amp; CSR Incidence</h3>
        <p>
          B-Rep face tessellations store separate vertex copies along every shared CAD edge; if left unwelded, every
          interior seam between two adjacent faces would look like a pair of open sheet boundaries.
          <code>weld_indexed_vertices()</code> shifts all vertices relative to
          <code>origin = mesh.vertices.front()</code> (avoiding floating-point cancellation or 64-bit grid overflow when
          a model sits far from the origin), quantizes each point into an integer cell
          <code>WeldCell(floor(x/tol), floor(y/tol), floor(z/tol))</code>, and scans all 27 cells
          <code>dx, dy, dz &isin; {-1, 0, 1}</code> around it. Whenever multiple admitted vertices lie within Euclidean
          distance <code>hypot(dx, dy, dz) &le; weld_tolerance</code>, Geometer always picks the
          <strong>minimum vertex ID</strong> (<code>candidate &lt; match</code>). Because the hash table is strictly
          lookup-only, the welded mesh depends solely on input vertex order and never on hash-bucket iteration order.
          (Callers whose vertices are already topologically stitched can bypass welding via
          <code>prepare_indexed_mesh_preserving_vertices()</code>.)
        </p>
        <aside class="algo-note">
          <p class="algo-note-title">Why Spatial Hashing Probes 3 &times; 3 &times; 3 = 27 Cells</p>
          <p>
            Probing only a vertex's own hash cell fails right along grid boundaries: two vertices separated by
            <code>0.001 &middot; tol</code> can sit at <code>x = 0.9995 &middot; tol</code> (cell 0) and
            <code>x = 1.0005 &middot; tol</code> (cell 1) and never meet. Because each cell cube has edge length
            <code>tol</code>, any other vertex within Euclidean distance <code>tol</code> can differ by at most &plusmn;1
            cell along X, Y, and Z. Inspecting the full <code>3 &times; 3 &times; 3 = 27</code> neighborhood guarantees
            that no valid weld partner is ever stranded across a cell wall.
          </p>
        </aside>
        <p>
          Next, every surviving non-degenerate triangle stores its unit geometric normal (<code>|n| &gt; 1e-15</code>)
          and registers its three undirected edges into a flat <strong>Compressed Sparse Row (CSR)</strong> adjacency
          table: each <code>FastHlrPreparedEdge</code> carries <code>{vertices, first_incident, incident_count}</code>,
          pointing into a single contiguous <code>prepared.incident_triangles</code> array. Before projection starts,
          <code>valid_prepared_mesh()</code> verifies that every triangle normal agrees with its geometric cross product
          within <code>1 &minus; 1e-9</code> and that every triangle covers all three of its edges
          (<code>covered_edges[t] == 0x7U</code>).
        </p>
        <aside class="algo-note">
          <p class="algo-note-title">Why Compressed Sparse Row (CSR) Adjacency?</p>
          <p>
            A naive <code>std::vector&lt;uint32_t&gt;</code> per edge allocates tens of thousands of scattered heap
            blocks to hold mostly two-element adjacency lists. CSR packs all incident triangle IDs back-to-back in one
            contiguous buffer and reduces each edge descriptor to a pair of 32-bit integers —
            <code>first_incident</code> and <code>incident_count</code>. Incident-triangle checks during visibility
            splitting become two consecutive integer reads straight from L1 cache.
          </p>
        </aside>
      </div>

      <div class="algo-step">
        <h3>2. Feature Edge Classification: Boundary, Crease &amp; Silhouette</h3>
        <p>
          Walking through <code>prepared.edges</code>, <code>project_fast_hlr_detail_with_scale()</code> classifies each
          edge into a 3-bit category mask (<code>kBoundaryCategory = 1</code>, <code>kCreaseCategory = 2</code>,
          <code>kSilhouetteCategory = 4</code>) and skips edges matching no enabled category. Any edge whose
          <code>incident_count != 2</code> is tagged as a <strong>boundary</strong> — capturing open sheets, B0 section
          cuts, and non-manifold junctions. Manifold edges (<code>incident_count == 2</code>) are tagged as a
          <strong>crease</strong> by <code>edge_is_crease()</code> when their two incident triangles come from distinct
          <code>source_face</code>s (or <code>kFastHlrUnspecifiedSourceFace</code>) and satisfy
          <code>dot(n1, n2) &lt; cos(crease_angle_rad)</code>. Finally, <code>edge_is_silhouette()</code> evaluates
          <code>f1 = dot(n1, basis.z)</code> and <code>f2 = dot(n2, basis.z)</code> against a
          <code>tol = 1e-12</code> grazing band and marks a <strong>silhouette</strong> whenever the two faces straddle
          the horizon or transition across it:
          <code>(f1 &gt; tol &amp;&amp; f2 &lt; -tol) || (f1 &lt; -tol &amp;&amp; f2 &gt; tol) || (first_grazing != second_grazing)</code>.
        </p>
        <p>
          Every surviving edge carries a canonical <code>FragmentProvenance(category_mask, first_source_face,
          second_source_face, unique_edge)</code> with <code>first_source_face &le; second_source_face</code>, keeping
          edges from distinct CAD face pairs separated through collinear reconstruction and curve fitting.
        </p>

        <figure class="diagram">
          <svg viewBox="0 0 920 215" role="img" aria-label="Geometric criteria for Boundary, Crease, and Silhouette edge classification in Fast HLR">
            <!-- Boundary -->
            <rect x="16" y="16" width="280" height="184" class="d-box" />
            <text x="156" y="39" text-anchor="middle" class="d-label-rose">BOUNDARY (count != 2)</text>
            <polygon points="56,144 156,74 240,144" class="d-box-2" />
            <line x1="56" y1="144" x2="156" y2="74" class="d-rose-stroke" stroke-width="3" />
            <text x="156" y="170" text-anchor="middle" class="d-text">1 incident triangle</text>
            <text x="156" y="188" text-anchor="middle" class="d-sub">Open shell / B0 clip edge</text>

            <!-- Crease -->
            <rect x="320" y="16" width="280" height="184" class="d-box" />
            <text x="460" y="39" text-anchor="middle" class="d-label-ok">CREASE (n1 · n2 &lt; cos θ)</text>
            <polygon points="356,144 460,82 460,152" class="d-box-2" />
            <polygon points="564,144 460,82 460,152" class="d-host" />
            <line x1="460" y1="82" x2="460" y2="152" class="d-ok-stroke" stroke-width="3" />
            <line x1="418" y1="112" x2="392" y2="76" class="d-line" />
            <line x1="502" y1="112" x2="528" y2="76" class="d-line" />
            <text x="382" y="72" class="d-sub">n1</text>
            <text x="530" y="72" class="d-sub">n2</text>
            <text x="460" y="172" text-anchor="middle" class="d-text">Sharp dihedral angle</text>
            <text x="460" y="188" text-anchor="middle" class="d-sub">Distinct (or unspecified) face</text>

            <!-- Silhouette -->
            <rect x="624" y="16" width="280" height="184" class="d-box" />
            <text x="764" y="39" text-anchor="middle" class="d-label-accent">SILHOUETTE (sign flip)</text>
            <path d="M 672,148 Q 764,62 856,148" fill="none" class="d-stroke-only" stroke-width="2" />
            <circle cx="764" cy="105" r="5" class="d-accent-dot" />
            <line x1="722" y1="116" x2="704" y2="80" class="d-ok-stroke" stroke-width="2" />
            <line x1="806" y1="116" x2="824" y2="148" class="d-rose-stroke" stroke-width="2" />
            <text x="692" y="74" class="d-sub">n1·v &gt; 0</text>
            <text x="822" y="162" class="d-sub">n2·v &lt; 0</text>
            <text x="764" y="172" text-anchor="middle" class="d-text">Front-to-back fold</text>
            <text x="764" y="188" text-anchor="middle" class="d-sub">Includes ±1e-12 grazing band</text>
          </svg>
          <figcaption>
            Figure 2.1 — Exact edge classification criteria in <code>fast_hlr.cpp</code>. Only edges matching at least one enabled category enter the visibility solver.
          </figcaption>
        </figure>
      </div>

      <div class="algo-step">
        <h3>3. Linear Depth Planes, Adaptive <code>TriangleGrid</code> &amp; 1D Interval Occlusion</h3>
        <p>
          Classifying candidate edges tells us which lines belong in the drawing, not which portions are visible. To
          resolve occlusion analytically without rasterizing a Z-buffer, every active projected triangle
          (<code>longest_edge &gt; projected_tolerance</code> and
          <code>|area2| &gt; projected_tolerance * longest_edge</code>) is flipped to CCW orientation and precomputes
          its exact affine depth plane <code>z(x, y) = depth_x * x + depth_y * y + depth_constant</code> via 2D
          <strong>Cramer&rsquo;s rule</strong>. Requiring the plane to match the three vertex depths yields two linear
          equations in <code>(depth_x, depth_y)</code> whose 2&times;2 coefficient matrix holds the two projected edge
          vectors <code>p1 &minus; p0</code> and <code>p2 &minus; p0</code>; its determinant is literally
          <code>area2</code>, so substituting the depth differences <code>(z1 &minus; z0, z2 &minus; z0)</code> into
          each column in turn solves both slopes in closed form without matrix inversion. Those triangles are indexed
          into an adaptive <code>D &times; D</code> uniform
          grid (<code>D = clamp(ceil(sqrt(T / 8)), 1, 256)</code>) guarded by <code>max_grid_references</code>. When an
          edge queries the grid, a monotonically increasing <code>generation_</code> stamp deduplicates triangles in
          <em>O(1)</em> without zeroing the <code>seen_</code> array, and sorting the returned IDs keeps candidate
          evaluation bit-identical across runs.
        </p>
        <p>
          Each candidate edge is parameterized as <code>P(t) = start + t * (end &minus; start)</code> for
          <code>t &isin; [0, 1]</code>, and tested against every non-incident triangle returned by
          <code>grid.query()</code> (bounded by <code>max_candidate_pairs</code>, status code <code>6</code>). First,
          <code>clip_segment_to_triangle()</code> clips <code>[0, 1]</code> against the triangle's three 2D half-planes
          to produce the projected overlap <code>[t0, t1]</code>. Next, <code>hidden_subinterval()</code> evaluates the
          linear depth difference <code>&Delta;z(t) = z_tri(P(t)) &minus; z_edge(t) = diff_start + diff_slope * t</code>
          over <code>[t0, t1]</code> against <code>depth_tolerance</code>, keeping the whole interval if both endpoints
          lie behind the triangle or splitting cleanly at the exact crossing root
          <code>t* = (depth_tolerance &minus; diff_start) / diff_slope</code> when the edge passes from front to back.
          After all candidates finish, Geometer merges hidden intervals (gap <code>1e-12</code>) and coplanar seam
          intervals (gap <code>0.0</code>), unions them into <code>excluded</code>, and calls
          <code>subtract_intervals({{0, 1}}, excluded)</code> to recover exact visible fragments (dropping slivers
          <code>&le; 1e-12</code>). When dashed hidden lines are enabled,
          <code>subtract_intervals(merged_hidden, merged_seams)</code> prevents suppressed coplanar seams from
          reappearing as phantom dashed strokes.
        </p>
        <aside class="algo-note">
          <p class="algo-note-title">How Cyrus-Beck Clipping &amp; 1D Depth Root-Finding Work</p>
          <p>
            <strong>Cyrus-Beck parametric clipping</strong> intersects a line segment
            <code>P(t) = S + t &middot; D</code> with any convex polygon by tightening an entering bound
            <code>t_E</code> and a leaving bound <code>t_L</code> (initialized to <code>[0, 1]</code>) against each edge
            half-plane in turn. For a CCW triangle edge <code>a &rarr; b</code> with vector
            <code>e = (edge_x, edge_y)</code>, the 2D cross product <code>e &times; (P(t) &minus; a)</code> measures the
            signed distance along the <strong>inward normal</strong> <code>(&minus;edge_y, edge_x)</code> scaled by
            <code>|e|</code>. Writing that linear test as <code>constant + slope &middot; t &ge; threshold</code> (with
            <code>threshold = &minus;projected_tolerance * |e|</code>) resolves every edge in two branches: if
            <code>|slope| &le; 1e-18</code>, the segment runs parallel to the edge and is rejected immediately when
            <code>constant &lt; threshold</code>; otherwise, at the crossing
            <code>t_cross = (threshold &minus; constant) / slope</code>, a positive <code>slope</code> means the ray is
            <em>entering</em> the half-plane (<code>t_E = max(t_E, t_cross)</code>) while a negative <code>slope</code>
            means it is <em>leaving</em> (<code>t_L = min(t_L, t_cross)</code>). Whenever <code>t_E &ge; t_L</code>, the
            segment misses the triangle completely.
          </p>
          <p>
            Over a surviving 2D overlap <code>[t_E, t_L]</code>, both the edge's depth <code>z_edge(t)</code> and the
            triangle plane's depth <code>z_tri(P(t))</code> are linear functions of <code>t</code>. Their difference
            <code>&Delta;z(t)</code> is therefore a single straight line in 1D. If one endpoint satisfies
            <code>&Delta;z &gt; depth_tolerance</code> and the other does not, the edge crosses behind the triangle at
            one exact closed-form root <code>t* = (depth_tolerance &minus; diff_start) / diff_slope</code> — splitting
            piercing or sloping intersections with machine precision and zero Z-buffer aliasing.
          </p>
        </aside>

        <figure class="diagram">
          <svg viewBox="0 0 920 240" role="img" aria-label="2D triangle edge clipping and 1D depth difference crossing diagram for Fast HLR occlusion interval splitting">
            <!-- Left: 2D projection -->
            <rect x="16" y="16" width="424" height="208" class="d-box" />
            <text x="34" y="40" class="d-label-accent">2D CYRUS-BECK OVERLAP [t0, t1]</text>
            <polygon points="150,62 340,78 242,196" class="d-host" />
            <text x="242" y="158" text-anchor="middle" class="d-sub">Occluder Triangle</text>
            <!-- Candidate edge -->
            <line x1="54" y1="156" x2="180" y2="124" class="d-ok-stroke" stroke-width="3" />
            <line x1="180" y1="124" x2="310" y2="91" class="d-rose-stroke" stroke-width="2.5" stroke-dasharray="6 4" />
            <line x1="310" y1="91" x2="404" y2="67" class="d-ok-stroke" stroke-width="3" />
            <circle cx="54" cy="156" r="4" class="d-ok-dot" />
            <circle cx="180" cy="124" r="4" class="d-warn-dot" />
            <circle cx="310" cy="91" r="4" class="d-warn-dot" />
            <circle cx="404" cy="67" r="4" class="d-ok-dot" />
            <text x="54" y="176" text-anchor="middle" class="d-sub">t=0</text>
            <text x="180" y="144" text-anchor="middle" class="d-label-warn">t0</text>
            <text x="310" y="112" text-anchor="middle" class="d-label-warn">t1</text>
            <text x="404" y="88" text-anchor="middle" class="d-sub">t=1</text>

            <!-- Right: 1D depth profile -->
            <rect x="460" y="16" width="444" height="208" class="d-box" />
            <text x="478" y="40" class="d-label-ok">1D DEPTH PROFILE Δz(t) = z_tri(t) - z_edge(t)</text>
            <!-- Axes -->
            <line x1="500" y1="146" x2="870" y2="146" class="d-stroke-only" stroke-width="1.2" />
            <line x1="500" y1="56" x2="500" y2="178" class="d-stroke-only" stroke-width="1.2" />
            <!-- Depth tolerance line -->
            <line x1="500" y1="126" x2="870" y2="126" class="d-warn-stroke" stroke-dasharray="4 4" />
            <text x="508" y="120" text-anchor="start" class="d-label-warn">+depth_tolerance</text>
            <!-- Linear depth difference segment over [t0, t1] -->
            <line x1="585" y1="164" x2="790" y2="70" class="d-line" stroke-width="2.5" />
            <!-- Crossing t* -->
            <circle cx="668" cy="126" r="5" class="d-rose-dot" />
            <line x1="668" y1="126" x2="668" y2="196" class="d-rose-stroke" stroke-dasharray="3 3" />
            <line x1="790" y1="70" x2="790" y2="196" class="d-rose-stroke" stroke-dasharray="3 3" />
            <!-- Interval bar at bottom -->
            <line x1="500" y1="196" x2="668" y2="196" class="d-ok-stroke" stroke-width="5" />
            <line x1="668" y1="196" x2="790" y2="196" class="d-rose-stroke" stroke-width="5" />
            <line x1="790" y1="196" x2="870" y2="196" class="d-ok-stroke" stroke-width="5" />
            <text x="584" y="213" text-anchor="middle" class="d-sub">visible</text>
            <text x="729" y="213" text-anchor="middle" class="d-label-rose">hidden [t*, t1]</text>
            <text x="830" y="213" text-anchor="middle" class="d-sub">visible</text>
          </svg>
          <figcaption>
            Figure 2.2 — Exact 1D interval splitting: Cyrus-Beck finds <code>[t0, t1]</code> in 2D, then linear depth root-finding solves <code>t*</code> so piercing or overlapping edges split cleanly at the exact intersection point.
          </figcaption>
        </figure>
      </div>

      <div class="algo-step">
        <h3>4. Coplanar Seam Suppression (<code>fast_hlr_seams.cpp</code>), Disjoint-Set Reconstruction &amp; Curve Hand-Off</h3>
        <p>
          Two flush CAD faces meeting along a modeling split line — like a pair of coplanar pads sharing a partition
          edge — can emit false boundary strokes even though the physical surface continues without a step. When
          <code>suppress_coplanar_seams</code> is enabled, <code>coplanar_continuation_interval()</code> checks whether a
          neighboring support triangle from a distinct <code>source_face</code> bridges smoothly across the edge. Both
          normals must face the camera (<code>dot(n, view_dir) &gt; 1e-12</code>) and agree within
          <code>cos(coplanar_seam_angle_rad)</code>, and the support plane must match the edge's depth at both
          endpoints of <code>[t0, t1]</code> within <code>coplanar_seam_depth_tolerance</code>. Geometer then confirms
          that no vertex of the support triangle crosses onto the continuation side past
          <code>projected_tolerance * edge_length</code> while at least one vertex reaches onto the opposite side past
          <code>coplanar_seam_lateral_tolerance * edge_length</code>. Finally, three lateral interior probes — placed at
          <code>t0 + inset</code>, <code>(t0 + t1)/2</code>, and <code>t1 &minus; inset</code> (where
          <code>inset = 2 * coplanar_seam_lateral_tolerance / edge_length</code>) and stepped across the edge by
          <code>coplanar_seam_lateral_tolerance</code> — must all pass <code>point_in_projected_triangle()</code>.
          Probing both inset ends alongside the midpoint rejects grazing corners that touch only the center of the
          interval.
        </p>
        <p>
          With all visible and hidden intervals extracted, <code>fast_hlr_reconstruct.cpp</code> stitches split straight
          edges back into clean long strokes with zero geometric drift. Fragments are first bucketed by identical
          <code>FragmentProvenance(category_mask, first_source_face, second_source_face, unique_edge)</code>. Inside
          each bucket, any shared degree-2 topology vertex joins its two incident fragments inside a
          <code>DisjointSet</code> only when <code>exact_collinear_continuation()</code> confirms opposite outward
          directions and an exact zero 2D cross product (<code>dot &lt; 0.0 &amp;&amp; cross == 0.0</code>). Before
          collapsing a connected chain to its two outer endpoints, <code>replacement_preserves_locus()</code> checks
          that every interior endpoint has exact zero perpendicular area (<code>area == 0.0</code>) against the
          replacement chord — rejecting the merge rather than tolerating even a single ULP of drift.
        </p>
        <aside class="algo-note">
          <p class="algo-note-title">How Disjoint-Set Union (Union-Find) Flattens Chains in Near-<em>O(1)</em> Time</p>
          <p>
            A <strong>Disjoint-Set Union</strong> represents connected components in a single flat array
            <code>parents[0..N&minus;1]</code> where each fragment initially points to itself. Calling
            <code>root(item)</code> climbs to the component representative while performing
            <strong>path halving</strong> — rewriting <code>parents[item] = parents[parents[item]]</code> at each hop
            so trees compress toward depth 1 in a single non-recursive loop (amortized <em>O(&alpha;(N))</em>,
            effectively constant time). Calling <code>join(a, b)</code> always attaches the higher root beneath the
            lower root (<code>parents[high] = low</code>), giving every collinear chain a deterministic representative ID
            independent of edge traversal order.
          </p>
        </aside>
        <p>
          When <code>c0</code> curve chaining or fitting is active
          (<code>options.chain_paths || options.fit_arcs || options.fit_beziers</code>),
          <code>project_fast_hlr_detail_with_scale()</code> calls
          <code>reconstruct_collinear_fragments_grouped()</code> instead of flattening everything into one list. That
          partitions reconstructed double-precision segments by
          <code>FaceGroupKey(category_mask, first_source_face, second_source_face)</code> and hands those
          <strong>pre-quantized face groups</strong> directly to
          <code>illustration_detail::fit_grouped_projected_segments()</code>, allowing Chapter 4 to fit circular arcs
          and cubic B&eacute;ziers along clean CAD face intersections before grid snapping, without ever bridging across
          unrelated faces.
        </p>
      </div>
    </section>

    <section class="section" aria-labelledby="refs-ch2-heading">
      <div class="section-head">
        <h2 id="refs-ch2-heading">References &amp; Further Reading</h2>
        <span class="badge">Primary papers, textbooks &amp; reference engines</span>
      </div>
      <ol class="ref-list">
        <li>
          <span class="ref-cite">Mike Cyrus and Jay Beck (1978). &ldquo;Generalized Two- and Three-Dimensional Clipping.&rdquo; <em>Computers &amp; Graphics</em>, Vol. 3, No. 1.</span>
          <p class="ref-note">
            Formulates parametric line clipping against arbitrary convex polygons and polyhedra by classifying each boundary crossing as entering or leaving via inward normal dot products, yielding the exact <code>[t_E, t_L]</code> tightening loop in <code>clip_segment_to_triangle()</code>.
          </p>
        </li>
        <li>
          <span class="ref-cite">Arthur Appel (1967). &ldquo;The Notion of Quantitative Invisibility and the Machine Rendering of Solids.&rdquo; <em>Proceedings of the 22nd ACM National Conference</em>.</span>
          <p class="ref-note">
            Introduces object-space hidden-line removal and the core geometric insight that an edge&rsquo;s visibility changes only where it crosses a silhouette or contour boundary&mdash;the foundation of analytic 1D interval splitting along projected CAD edges.
          </p>
        </li>
        <li>
          <span class="ref-cite">Ivan E. Sutherland, Robert F. Sproull, and Robert A. Schumacker (1974). &ldquo;A Characterization of Ten Hidden-Surface Algorithms.&rdquo; <em>ACM Computing Surveys</em>, Vol. 6, No. 1.</span>
          <p class="ref-note">
            Unifies hidden-line and hidden-surface solvers as multi-dimensional sorting pipelines exploiting spatial coherence, framing the exact trade-off between object-space analytic visibility and image-space Z-buffers.
          </p>
        </li>
        <li>
          <span class="ref-cite">Christer Ericson (2004). <em>Real-Time Collision Detection</em>. Morgan Kaufmann.</span>
          <p class="ref-note">
            Chapter 7 derives uniform grids, spatial hashing, and why probing the full 3&times;3&times;3 neighborhood prevents missed matches across cell walls (as in <code>weld_indexed_vertices()</code>), while Chapter 11 details floating-point tolerance design for geometric predicates.
          </p>
        </li>
        <li>
          <span class="ref-cite">Robert E. Tarjan and Jan van Leeuwen (1984). &ldquo;Worst-Case Analysis of Set Union Algorithms.&rdquo; <em>Journal of the ACM</em>, Vol. 31, No. 2.</span>
          <p class="ref-note">
            Proves tight amortized <em>O</em>(&alpha;(<em>N</em>)) bounds not only for classical path compression, but also for single-pass path halving (<code>parents[i] = parents[parents[i]]</code>)&mdash;the non-recursive loop <code>fast_hlr_reconstruct.cpp</code> uses to flatten collinear fragment chains.
          </p>
        </li>
        <li>
          <span class="ref-cite">Yousef Saad (2003). <em>Iterative Methods for Sparse Linear Systems</em> (2nd ed.). SIAM.</span>
          <p class="ref-note">
            Chapter 3 formalizes Compressed Sparse Row (CSR) indexing into one contiguous offset-addressed buffer, explaining why packing incident triangle IDs back-to-back eliminates heap scatter and pointer chasing in tight visibility loops.
          </p>
        </li>
        <li>
          <span class="ref-cite">Open CASCADE Technology (OCCT). <em>Hidden Line Removal (<code>HLRBRep_Algo</code> &amp; <code>HLRBRep_PolyAlgo</code>)</em>. <a href="https://dev.opencascade.org/" target="_blank" rel="noopener noreferrer">dev.opencascade.org</a></span>
          <p class="ref-note">
            Reference exact B-Rep and polyhedral HLR implementation in Open CASCADE; comparing its analytic curve-surface intersection solver against Geometer&rsquo;s indexed-triangle interval algebra explains why mesh-domain HLR stays bounded in time and WASM memory on dense STEP assemblies.
          </p>
        </li>
      </ol>
    </section>

    <section class="section">
      <div class="pager">
        <a class="btn" href="mesh-shadow-outline.html">&larr; Chapter 1: Mesh Shadow Outline</a>
        <a class="btn btn-primary" href="toon-illustration.html">Next: Chapter 3 — Toon Shading &amp; Fusion &rarr;</a>
      </div>
    </section>`,
  });
}

export function renderToonIllustrationPage(catalogDigest, demos) {
  return pageShell({
    title: "Toon Shading, Clipping B0 & Surface Fusion",
    description:
      "C++ implementation deep dive into Geometer's mesh_illustration_*.cpp, illustration_clipping.cpp, and analytic_illustration_lowering.cpp: half-space clipping B0, 512-cell occlusion pre-cull, Kosaraju SCC painter order, linear-sRGB toon shading, and mobility-constrained surface fusion.",
    activeSlug: "toon",
    catalogDigest,
    content: `    <section class="hero">
      <p class="eyebrow">Chapter 03 &middot; mesh_illustration_*.cpp &middot; illustration_clipping.cpp &middot; analytic_illustration_lowering.cpp</p>
      <h1>Toon Shading, Clipping B0 &amp; Surface Fusion</h1>
      <p class="lede">
        Technical CAD drawings need clean flat or quantized shading, exact depth ordering without z-fighting,
        repeatable section cuts, and compact vector paths instead of tens of thousands of SVG triangles.
        Geometer chains six C++ stages to produce bit-identical SVG and raw drawing geometry across native C++,
        Rust, Python, and WASM.
      </p>
      <div class="demo-strip">
        <p><strong>Experiment live in WebAssembly:</strong> Upload any local <code>.step</code> assembly into the <strong>STEP Illustration Lab</strong> to tune toon bands, rim light, remeshing deflection, surface fusion, and SVG export.</p>
        <a class="btn btn-primary" href="${demos.illustrationHref}">${demos.withWasmDemos ? "Launch Live Illustration Lab &#8599;" : "WASM Illustration Lab Guide &rarr;"}</a>
      </div>
    </section>

    <section class="section" aria-labelledby="toon-lab-heading">
      <div class="section-head">
        <h2 id="toon-lab-heading">Interactive Toon Shading, B0 Clip &amp; Fusion Lab</h2>
        <span class="badge">Live linear-sRGB shading, band quantization, rim light &amp; fused polygon loops</span>
      </div>
      <div class="viz-shell" data-geometer-viz data-viz-preset="toon" data-viz-model="cap">
        <div class="viz-toolbar">
          <div class="viz-group">
            <button type="button" class="viz-btn is-active" data-ctrl="stage" data-value="toon">Toon Fills + Fusion</button>
            <button type="button" class="viz-btn" data-ctrl="stage" data-value="illustration">Full Illustration</button>
            <button type="button" class="viz-btn" data-ctrl="stage" data-value="wireframe">Source Triangles</button>
          </div>
          <div class="viz-group">
            <label class="viz-select">Model
              <select data-ctrl="model">
                ${modelOptions("cap")}
              </select>
            </label>
            <button type="button" class="viz-btn is-active" data-ctrl="play">Pause</button>
            <button type="button" class="viz-btn" data-ctrl="view" data-value="iso">Iso</button>
            <button type="button" class="viz-btn" data-ctrl="view" data-value="front">Front</button>
          </div>
        </div>
        <div class="viz-stage">
          <canvas aria-label="Interactive Toon Shading and Surface Fusion demonstration"></canvas>
        </div>
        <div class="viz-controls">
          <label class="viz-select">Style
            <select data-ctrl="shading">
              <option value="toon">toon</option>
              <option value="banded">banded</option>
              <option value="lambert">lambert</option>
              <option value="flat">flat</option>
              <option value="unlit">unlit</option>
            </select>
          </label>
          <label class="viz-range">Bands <input type="range" min="2" max="8" step="1" value="4" data-ctrl="bands"> <span data-readout="bands">4</span></label>
          <label class="viz-range">Rim <input type="range" min="0" max="1" step="0.05" value="0.35" data-ctrl="rim"> <span data-readout="rim">0.35</span></label>
          <label class="viz-check"><input type="checkbox" checked data-ctrl="fusion"> Highlight fused polygons (green)</label>
          <label class="viz-check"><input type="checkbox" data-ctrl="mesh-edges"> Show raw triangle seams</label>
          <label class="viz-check"><input type="checkbox" data-ctrl="clip-toggle"> B0 Clip</label>
          <label class="viz-range">Clip Z <input type="range" min="-0.75" max="0.90" step="0.05" value="0.25" data-ctrl="clip-z"> <span data-readout="clip">0.25 mm</span></label>
        </div>
        <div class="viz-statusbar">
          <span data-role="stats">Shading &amp; fusing surfaces…</span>
          <span class="viz-hint">Toggle "Show raw triangle seams" vs. "Highlight fused polygons" to see SVG command reduction</span>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="toon-steps-heading">
      <div class="section-head">
        <h2 id="toon-steps-heading">Stage-by-Stage C++ Walkthrough</h2>
        <span class="badge">Six deterministic stages</span>
      </div>

      <div class="algo-step">
        <h3>1. Source Preparation: STEP/XCAF LRU &amp; Analytic 2.5D Lowering</h3>
        <p>
          <code>geometry.model_illustration.c0</code> (and its <code>b0</code> predecessor) accepts either a raw STEP attachment (cached in a process-local
          64-entry / 256 MiB deep-copy LRU keyed by exact STEP bytes and tessellation options) or an attachment-free
          <code>kind: "analytic"</code> scene lowered by <code>analytic_illustration_lowering.cpp</code>. Analytic
          definitions validate profile outer and hole rings against self-intersection and boundary contact (within a
          <code>10,000,000</code> topology-pair budget), triangulate extrusions, vertical cylinders, and spheres at
          default linear and angular deflection (<code>0.1</code> / <code>0.5</code>), and place occurrences through
          validated column-major affine matrices &mdash; transforming normals by the inverse-transpose
          <code>(A<sup>&minus;1</sup>)<sup>T</sup></code> (sign-corrected cofactor) matrix and flipping triangle winding
          whenever the 3&times;3 determinant is negative.
        </p>
      </div>

      <div class="algo-step">
        <h3>2. Ordered 3D Half-Space Clipping B0 (<code>illustration_clipping.cpp</code>)</h3>
        <p>
          Before bounds calculation, HLR, or shading, <code>prepare_illustration_fragment()</code> clips the scene
          against 1–16 ordered 3D half-space planes. Each plane normal is normalized in <strong>two bounded division
          stages</strong> — dividing first by <code>max(|nx|, |ny|, |nz|)</code> and then by the scaled
          <code>std::hypot</code> — so even an extreme <code>DBL_MAX</code> normal across all three axes never overflows
          during squaring, before canonicalizing normal, distance, and tolerance to <code>1e12</code> decimal precision.
          A vertex stays inside a plane's retained half-space whenever:
        </p>
        <pre><code>dot(normal, point) &minus; distance_mm + tolerance_mm &ge; 0.0</code></pre>
        <aside class="algo-note">
          <p class="algo-note-title">How Sutherland-Hodgman Half-Space Triangle Clipping Works</p>
          <p>
            <strong>Sutherland-Hodgman clipping</strong> starts with a triangle's three vertices as a convex polygon and
            streams that vertex ring sequentially through each clipping plane. For every directed edge
            <code>(first &rarr; second)</code> around the current ring, it evaluates signed distances <code>d1</code> and
            <code>d2</code> (inside iff <code>d &ge; 0</code>). If <code>first</code> is inside, it emits
            <code>first</code> into the next ring; if <code>first</code> and <code>second</code> lie on opposite sides
            of the plane (<code>first_inside != second_inside</code>), it solves the exact zero-crossing fraction
            <code>amount = clamp(d1 / (d1 &minus; d2), 0, 1)</code> and emits the linearly interpolated intersection
            vertex, snapping its coordinates to <code>1e12</code> decimal precision and renormalizing its interpolated vertex
            normal. Because intersecting a convex polygon with a half-space always yields another convex polygon (adding
            at most one vertex per plane), once all planes finish, <code>remove_duplicate_vertices()</code> collapses
            coincident corners within <code>epsilon = max(1e-12, 32 * DBL_EPSILON * scale)</code> and a simple triangle
            fan <code>(polygon[0], polygon[fan], polygon[fan+1])</code> re-triangulates the clipped face while dropping
            degenerate slivers (<code>|cross| &le; epsilon&sup2;</code>).
          </p>
        </aside>
        <p>
          Every stage obeys hard ceilings (<code>2,000,000</code> output triangles, <code>6,000,000</code> generated
          vertices, <code>8,000,000</code> intersections, and <code>32,000,000</code> edge-plane tests), and
          <code>cap_policy = "none"</code> leaves freshly sliced edges as open mesh boundaries for Chapter 2's HLR.
          Geometer hashes two SHA-256 content digests over the exact clipped output —
          <code>geometer.illustration.fragment.b0</code> (positions, indices, normals, materials) and
          <code>geometer.illustration.linework.b0</code> (geometry-only) — letting callers verify that fills and HLR
          linework came from the identical clipped geometry.
        </p>

        <figure class="diagram">
          <svg viewBox="0 0 920 205" role="img" aria-label="B0 3D half-space triangle clipping splitting a triangle into a retained quad and two output triangles with dual SHA-256 digests">
            <rect x="16" y="16" width="280" height="172" class="d-box" />
            <text x="156" y="39" text-anchor="middle" class="d-label-accent">INPUT TRIANGLE + PLANE</text>
            <polygon points="56,154 156,56 254,154" class="d-host" />
            <line x1="40" y1="106" x2="272" y2="106" class="d-warn-stroke" stroke-width="2" stroke-dasharray="6 4" />
            <text x="156" y="88" text-anchor="middle" class="d-label-rose">discard (d &lt; 0)</text>
            <text x="156" y="136" text-anchor="middle" class="d-label-ok">retain (d &gt;= 0)</text>

            <rect x="320" y="16" width="280" height="172" class="d-box" />
            <text x="460" y="39" text-anchor="middle" class="d-label-ok">INTERPOLATED RE-TRIANGULATION</text>
            <polygon points="360,154 410,106 510,106 560,154" class="d-ok-box" />
            <line x1="360" y1="154" x2="510" y2="106" class="d-line" stroke-dasharray="4 3" />
            <line x1="410" y1="106" x2="510" y2="106" class="d-rose-stroke" stroke-width="3" />
            <circle cx="410" cy="106" r="4" class="d-warn-dot" />
            <circle cx="510" cy="106" r="4" class="d-warn-dot" />
            <text x="460" y="96" text-anchor="middle" class="d-label-rose">cut boundary (cap_policy=none)</text>
            <text x="460" y="174" text-anchor="middle" class="d-sub">Snapped @ 1e12 scale</text>

            <rect x="624" y="16" width="280" height="172" class="d-box-2" />
            <text x="764" y="39" text-anchor="middle" class="d-label-warn">DUAL CONTENT DIGESTS</text>
            <rect x="646" y="58" width="236" height="46" class="d-box" />
            <text x="764" y="77" text-anchor="middle" class="d-text">fragment.b0 (SHA-256)</text>
            <text x="764" y="94" text-anchor="middle" class="d-sub">positions + normals + materials</text>
            <rect x="646" y="118" width="236" height="46" class="d-box" />
            <text x="764" y="137" text-anchor="middle" class="d-text">linework.b0 (SHA-256)</text>
            <text x="764" y="154" text-anchor="middle" class="d-sub">geometry-only HLR binding</text>
          </svg>
          <figcaption>
            Figure 3.1 — B0 half-space clipping runs before bounds, HLR, and shading; an entirely removed mesh returns a valid empty result with <code>empty: true</code> and absent bounds.
          </figcaption>
        </figure>
      </div>

      <div class="algo-step">
        <h3>3. Conservative 512-Cell Occlusion Pre-Cull (<code>mesh_illustration_occlusion.cpp</code>)</h3>
        <p>
          Dense mechanical assemblies bury thousands of internal triangles behind solid front panels. Before pairwise
          painter sorting touches them, <code>cull_hidden_triangles()</code> eliminates provably invisible geometry in
          linear time over a view-aligned grid sized to <code>512</code> cells across the largest view span. In the
          occluder pass, each opaque triangle (<code>opacity &ge; 1 &minus; 1e-12</code>) scans its covered rows using
          horizontal edge intersections <code>span_at(low)</code> and <code>span_at(high)</code>; a cell is written only
          when both scanlines span strictly past the cell's left and right walls by at least
          <code>coordinate_tolerance = max(span * 1e-9, 1e-12)</code>. For every fully covered cell, Geometer updates
          <code>occluded[cell] = max(occluded[cell], min(z_00, z_10, z_01, z_11))</code> — recording the triangle's
          <em>farthest</em> corner depth inside that cell.
        </p>
        <p>
          In the culling pass, every candidate triangle's footprint is padded by
          <code>reach = span * (0.003 / 2 + 1 / 10000) + coordinate_tolerance</code> — accounting for half of the
          <code>0.003 * span</code> SVG seam stroke plus one unit of the coarsest <code>1e-4 * span</code> SVG grid
          rounding. A candidate is dropped only if <em>every</em> cell touched by its padded band satisfies
          <code>occluded[cell] &gt; nearest_vertex_z + depth_tolerance</code>.
        </p>
        <aside class="algo-note">
          <p class="algo-note-title">Why Farthest Occluder vs. Nearest Candidate Depth Is Provably Sound</p>
          <p>
            A triangle's depth <code>z(x, y)</code> is an affine (linear) function across the 2D screen plane, and any
            linear function over a convex rectangle achieves its minimum at one of the four corners. Once an opaque
            triangle covers all four corners of cell <code>C</code>, <code>z_far = min(z_00, z_10, z_01, z_11)</code> is
            a mathematical lower bound on its depth everywhere inside <code>C</code>. Symmetrically, a candidate
            triangle's <code>nearest = max(z_0, z_1, z_2)</code> is an upper bound on its depth everywhere on its
            surface. Whenever <code>z_far(occluder, C) &gt; nearest(candidate) + depth_tolerance</code> holds on every
            cell <code>C</code> touched by the candidate's expanded paint, some opaque surface sits strictly closer to
            the camera at every point of the candidate. Partially covered cells, translucent occluders, and depth ties
            conservatively fail the check and retain the triangle — so the cull can never drop a visible pixel.
          </p>
        </aside>
      </div>

      <div class="algo-step">
        <h3>4. Exact Pairwise Depth DAG &amp; Kosaraju SCC Painter Order (<code>mesh_illustration_visibility.cpp</code>)</h3>
        <p>
          Surviving triangles enter a spatial broad phase (<code>grid = clamp(ceil(sqrt(N / 4)), 8, 192)</code>)
          capped by <code>WorkBudget</code>. For each overlapping bounding-box pair, <code>overlap_order()</code>
          clips projected triangle A against triangle B with 2D Sutherland-Hodgman (<code>clip_polygon()</code>), checks
          <code>significant_overlap()</code> (<code>|area| &gt; epsilon * scale * 4</code>), and evaluates
          <code>da &minus; db = depth_at(a, p) &minus; depth_at(b, p)</code> via exact barycentric interpolation at
          every vertex of the overlap polygon against <code>depth_epsilon = max(1, |da|, |db|) * 1e-10</code> (taken
          over the polygon). Whenever one triangle is nowhere behind the other within tolerance and strictly in front
          at least at one overlap vertex (<code>min &ge; &minus;depth_epsilon &amp;&amp; max &gt; depth_epsilon</code>,
          or symmetrically the reverse), Geometer records a directed <code>behind &rarr; front</code> edge in both
          <code>outgoing</code> and <code>reverse</code> adjacency lists.
        </p>
        <p>
          Because three triangles in 3D can overlap cyclically (A covers B, B covers C, C covers A), a raw pairwise
          graph is not guaranteed to be a DAG. <code>order_components()</code> condenses all cycles into supernodes
          using iterative <strong>Kosaraju's Strongly Connected Components</strong>, then orders the resulting DAG with
          <strong>Kahn's topological sort</strong> driven by a deterministic min-heap.
        </p>
        <aside class="algo-note">
          <p class="algo-note-title">How Kosaraju's Two-DFS Condensation &amp; Kahn's Topological Sort Work</p>
          <p>
            <strong>Kosaraju's algorithm</strong> partitions any directed graph into its exact strongly connected
            components in two linear <em>O(V + E)</em> passes using explicit iterative stacks (preventing recursion
            stack overflow on deep meshes). Pass 1 runs depth-first search across <code>outgoing</code> and appends each
            node to <code>finish</code> only after all its descendants have returned; any node in a "source" SCC (one
            with no incoming inter-component edges) finishes strictly later than every node downstream of it. Pass 2
            then iterates <code>finish</code> in <em>reverse</em> order while running DFS on the transposed graph
            <code>reverse</code>. Reversing every edge turns that last-finishing source SCC into a sink, so Pass 2's DFS
            visits every node in that SCC and stops cleanly at its boundary without leaking into any other component.
          </p>
          <p>
            Contracting each SCC into one supernode produces an acyclic condensation DAG.
            <strong>Kahn's topological sort</strong> tallies each supernode's in-degree <code>incoming[c]</code> and
            pushes every zero-in-degree supernode into a min-heap prioritized by
            <code>(mean_depth, min_input_order)</code>. Each step pops the farthest ready component, sorts its internal
            members by <code>(depth, order)</code> to emit them, and decrements <code>incoming[front]</code> on every
            outgoing neighbor (pushing any neighbor whose count hits <code>0</code>). Because ties break on depth and
            input order rather than hash layout, painter order is completely deterministic.
          </p>
        </aside>
      </div>

      <div class="algo-step">
        <h3>5. Physically Linear sRGB Toon Shading (<code>mesh_illustration_style.cpp</code>)</h3>
        <p>
          Once triangles stand in back-to-front painter order, Geometer computes each fill color through one shared
          routine, <code>triangle_fill()</code>, covering all five shading styles (<code>toon</code>,
          <code>banded</code>, <code>lambert</code>, <code>flat</code>, and <code>unlit</code>). Diffuse lighting
          dots the surface normal
          (<code>geometric_normal</code> in <code>flat</code> mode, vertex normal otherwise) against unit light
          direction <code>L</code>. In <code>toon</code> and <code>banded</code> modes, intensity is quantized into
          <code>B &isin; [2, 32]</code> steps using <code>js_round()</code> (ECMAScript halfway-toward-<code>+&infin;</code>
          rounding for exact cross-runtime parity between C++ and JS/WASM). <code>toon</code> mode then adds a grazing
          rim highlight plus a <code>+0.012</code> linear shadow lift, computing every color blend in
          <strong>linear light</strong> before IEC 61966-2-1 sRGB encoding:
        </p>
        <pre><code>intensity = clamp(clamp(ambient) + clamp(key_intensity, 0, 4) * max(0.0, dot(N, L)));
if (shading == toon || shading == banded)
    intensity = js_round(intensity * (bands - 1)) / (bands - 1);
rim = toon ? clamp(rim_amount) * clamp((1.0 - abs(dot(N, V)) - 0.45) / 0.55) : 0.0;
lit = srgb_to_linear(base[c]) * max(0.0, intensity) + (toon ? 0.012 : 0.0);
out = linear_to_srgb(lit + (1.0 - lit) * clamp(rim));</code></pre>
        <aside class="algo-note">
          <p class="algo-note-title">Why Linear-Light sRGB &amp; Schlick/Fresnel Grazing Rim Lighting Matter</p>
          <p>
            <strong>IEC 61966-2-1 linear light:</strong> Encoded sRGB bytes are gamma-compressed
            (roughly <code>v<sup>1/2.2</sup></code>) to allocate more precision to dark tones that human eyes distinguish
            more acutely. A stored sRGB value of <code>0.50</code> represents only <code>21.4%</code> physical
            luminance, not <code>50%</code>. Multiplying gamma-encoded bytes directly by <code>0.5</code> light
            intensity yields <code>0.25</code> sRGB — just <code>5.1%</code> physical luminance, a 4&times; drop instead
            of 2&times; — which crushes midtones and shifts hues across stepped bands. Decoding with
            <code>srgb_to_linear()</code> (<code>v / 12.92</code> for <code>v &le; 0.04045</code>, else
            <code>((v + 0.055) / 1.055)<sup>2.4</sup></code>), performing all lighting arithmetic in linear radiance,
            and re-encoding with <code>linear_to_srgb()</code> (<code>12.92 &middot; v</code> for
            <code>v &le; 0.0031308</code>, else <code>1.055 &middot; v<sup>1/2.4</sup> &minus; 0.055</code>) keeps every
            toon band evenly spaced and true to its CAD material color.
          </p>
          <p>
            <strong>Grazing Fresnel rim light:</strong> Real dielectric and metallic surfaces reflect sharply more light
            as the viewing angle grazes the surface (<code>|N &middot; V| &rarr; 0</code>), classically modeled in
            physically based shaders by Schlick's <code>(1 &minus; |N &middot; V|)<sup>5</sup></code> approximation. In
            <code>toon</code> mode, Geometer distills that silhouette glow into a clean piecewise-linear ramp,
            <code>clamp((1 &minus; |N &middot; V| &minus; 0.45) / 0.55)</code>: zero across front-facing CAD planes
            (<code>|N &middot; V| &ge; 0.55</code>) so flat faces stay crisp, then rising smoothly to
            <code>rim_amount</code> along curved horizons where it screen-blends toward white
            (<code>lit + (1 &minus; lit) * rim</code>) in linear light.
          </p>
        </aside>
      </div>

      <div class="algo-step">
        <h3>6. Mobility-Constrained Surface Fusion &amp; Coplanar Material Layering (<code>mesh_illustration_fusion.cpp</code>)</h3>
        <p>
          Emitting tens of thousands of individual shaded SVG triangles bloats file size and leaves subtle subpixel
          cracks along internal diagonals. Yet naively merging every adjacent same-color triangle can violate painter
          order whenever a differently colored triangle weaves between them in depth. To merge aggressively without ever
          inverting depth order, <code>mobility_intervals()</code> scans every overlapping pair of <em>different</em>
          paint <code>(back, front)</code> and tightens symmetric painter-slot bounds:
          <code>low[front] = max(low[front], back + 1)</code> and
          <code>high[back] = min(high[back], front &minus; 1)</code>, while collecting same-paint overlaps separately in
          <code>mobility.overlaps</code>.
        </p>
        <p>
          Next, <code>Fusion::find_candidates()</code> calls <code>fusion_edges(..., opaque_only = true)</code>
          (restricting fusion to opaque triangles with <code>opacity &ge; 0.999</code>), quantizes vertices to
          <code>(x / coord_tol, y / coord_tol, z / depth_tol)</code>, and pairs shared opposite-directed edges whose
          third vertices lie on opposite sides of the edge
          (<code>cross2(a, b, c_a) * cross2(a, b, c_b) &lt; &minus;coord_tol&sup2;</code>). Pairs sharing identical
          <code>fill</code> and <code>opacity</code> enter <code>candidates</code>; coplanar opaque pairs
          (<code>opacity &ge; 1 &minus; 1e-12</code> and <code>dot(n_a, n_b) &ge; 1 &minus; 1e-10</code>) also enter
          <code>coplanar</code> when <code>layer_coplanar_materials</code> is enabled. Candidate pairs are stably sorted
          by painter-index distance <code>|i &minus; j|</code> and united via <code>Disjoint</code> whenever the
          intersection of their mobility intervals remains non-empty
          (<code>max(group_low[a], group_low[b]) &le; min(group_high[a], group_high[b])</code>). Inside
          <code>Fusion::finish()</code>, any component that contains a same-paint self-overlap from
          <code>mobility.overlaps</code> is marked <code>unsafe</code> and safely falls back to emitting its individual
          triangles.
        </p>
        <p>
          When <code>layer_coplanar_materials</code> is enabled, <code>mesh_illustration_layers.cpp</code> goes one step
          further on multi-material flat faces (such as a dark IC body carrying bright silkscreen markings or pads).
          <code>layered_surface()</code> verifies that all members of a coplanar patch share normals within
          <code>1 &minus; 1e-10</code>, stay within <code>8 * max(coord_tol, depth_tol)</code> in depth of one
          reference plane, and span at least two material keys, sums each
          style's total projected area with <strong>Neumaier compensated summation</strong>, emits the largest-area
          material as one unbroken base footprint, and composites smaller material inlays directly on top — eliminating
          micro-seam cracks between adjacent colors. Finally, <code>fused_component()</code> cancels shared interior
          edges to trace outer and hole boundary rings, strips collinear vertices in one backtracking pass
          (<code>simplify_ring()</code>), and verifies zero non-adjacent segment intersections
          (<code>valid_rings()</code>). Because placing merged surfaces at their members' clamped mean painter index
          (<code>placement()</code>) can occasionally reorder two overlapping merged groups,
          <code>Fusion::finish()</code> runs <code>respect_overlaps()</code> — a final Kosaraju SCC + Kahn pass over
          all inter-group <code>mobility.ordered</code> edges — to lock in the final draw sequence.
        </p>
        <aside class="algo-note">
          <p class="algo-note-title">Why Mobility Intervals &amp; Neumaier Compensated Summation Are Needed</p>
          <p>
            <strong>Mobility intervals:</strong> Suppose teal triangle <code>A</code> sits at painter position
            <code>1</code>, amber bracket <code>B</code> sits at <code>3</code>, and teal triangle <code>C</code> sits
            at <code>5</code>. If <code>A</code> lies behind <code>B</code> and <code>B</code> lies behind
            <code>C</code>, merging <code>A</code> and <code>C</code> into one SVG path breaks painter order either way:
            drawing the merged polygon before <code>B</code> hides <code>C</code>, while drawing it after <code>B</code>
            paints <code>A</code> over <code>B</code>. Mobility intervals catch this algebraically: <code>A</code> gets
            <code>high[A] &le; 2</code> and <code>C</code> gets <code>low[C] &ge; 4</code>, so their empty intersection
            <code>[0..2] &cap; [4..6] = &empty;</code> blocks the merge. When <code>A</code> does <em>not</em> overlap
            <code>B</code>, its interval remains <code>[0..6]</code>,
            <code>[0..6] &cap; [4..6] = [4..6]</code> stays non-empty, and both merge cleanly at position <code>4</code>.
          </p>
          <p>
            <strong>Neumaier compensated summation:</strong> A single coplanar face frequently combines one broad
            housing triangle with hundreds of tiny chamfer slivers. Plain IEEE-754 addition rounds away the low-order
            mantissa bits of small triangle areas once the running sum grows large. Classic Kahan summation compensates
            lost bits assuming <code>|sum| &ge; |term|</code>, but drops precision whenever a tiny running total
            encounters a much larger triangle. Arnold Neumaier's 1974 refinement compares both magnitudes in
            <code>Area::add()</code>:
          </p>
          <pre><code>next = area + value;
correction += abs(area) &ge; abs(value) ? (area &minus; next) + value : (value &minus; next) + area;
area = next;</code></pre>
          <p>
            Returning <code>area + correction</code> preserves the lost tail bits in both directions, so the choice of
            base material versus inlay stays invariant across triangle ordering.
          </p>
        </aside>

        <figure class="diagram">
          <svg viewBox="0 0 920 245" role="img" aria-label="Mobility-constrained surface fusion showing symmetric mobility intervals, allowed vs rejected merges, and interior edge cancellation into one polygon ring">
            <!-- Left: mobility intervals -->
            <rect x="16" y="16" width="444" height="212" class="d-box" />
            <text x="34" y="40" class="d-label-accent">PAINTER-ORDER MOBILITY INTERVALS (N=7: 0..6)</text>
            <text x="34" y="70" class="d-text">Tri A (teal, pos=1)</text>
            <rect x="218" y="56" width="224" height="18" class="d-ok-box" />
            <text x="330" y="69" text-anchor="middle" class="d-sub">[0..6] disjoint from B</text>

            <text x="34" y="102" class="d-text">Tri B (amber, pos=3)</text>
            <rect x="218" y="88" width="150" height="18" class="d-warn-box" />
            <text x="293" y="101" text-anchor="middle" class="d-sub">[0..4] behind C</text>

            <text x="34" y="134" class="d-text">Tri C (teal, pos=5)</text>
            <rect x="346" y="120" width="96" height="18" class="d-ok-box" />
            <text x="394" y="133" text-anchor="middle" class="d-sub">[4..6] in front</text>

            <text x="34" y="166" class="d-label-ok">A &cup; C allowed: [0..6] &cap; [4..6] = [4..6] &rarr; pos 4</text>
            <text x="34" y="185" class="d-sub">Symmetric bounds: B(3) behind C(5) &rArr; high[B]=4, low[C]=4</text>
            <text x="34" y="209" class="d-label-rose">Forbidden if A behind B too: [0..2] &cap; [4..6] = &empty;</text>

            <!-- Right: ring fusion -->
            <rect x="478" y="16" width="426" height="212" class="d-box" />
            <text x="496" y="40" class="d-label-ok">COPLANAR RING FUSION &amp; SIMPLIFICATION</text>
            <polygon points="504,68 650,68 650,174 504,174" class="d-host" />
            <line x1="504" y1="68" x2="650" y2="174" class="d-divider" />
            <line x1="650" y1="68" x2="504" y2="174" class="d-divider" />
            <line x1="577" y1="68" x2="577" y2="174" class="d-divider" />
            <line x1="504" y1="121" x2="650" y2="121" class="d-divider" />
            <text x="577" y="198" text-anchor="middle" class="d-sub">8 same-fill triangles</text>

            <text x="690" y="126" text-anchor="middle" class="d-title">&rarr;</text>

            <polygon points="726,68 872,68 872,174 726,174" class="d-ok-box" />
            <circle cx="799" cy="121" r="22" class="d-box" />
            <text x="799" y="198" text-anchor="middle" class="d-label-ok">1 fused SVG path (+hole)</text>
          </svg>
          <figcaption>
            Figure 3.2 — Symmetric mobility intervals (<code>low[front] = max(low[front], back + 1)</code>, <code>high[back] = min(high[back], front - 1)</code>) permit merging A and C when disjoint from B, while rejecting any merge that would jump across an overlapping intervening triangle.
          </figcaption>
        </figure>
      </div>
    </section>

    <section class="section" aria-labelledby="refs-ch3-heading">
      <div class="section-head">
        <h2 id="refs-ch3-heading">References &amp; Further Reading</h2>
        <span class="badge">Primary papers, standards &amp; rendering texts</span>
      </div>
      <ol class="ref-list">
        <li>
          <span class="ref-cite">Ivan E. Sutherland and Gary W. Hodgman (1974). &ldquo;Reentrant Polygon Clipping.&rdquo; <em>Communications of the ACM</em>, Vol. 17, No. 1.</span>
          <p class="ref-note">
            Presents the streaming one-plane-at-a-time vertex pipeline for clipping a convex polygon against arbitrary 2D edges or 3D half-spaces, showing why each plane adds at most one vertex and preserves convexity for trivial fan re-triangulation in <code>illustration_clipping.cpp</code>.
          </p>
        </li>
        <li>
          <span class="ref-cite">Tomas Akenine-M&ouml;ller, Eric Haines, Naty Hoffman, Angelo Pesce, Micha&#322; Iwanicki, and S&eacute;bastien Hillaire (2018). <em>Real-Time Rendering</em> (4th ed.). A K Peters / CRC Press. <a href="https://www.realtimerendering.com/" target="_blank" rel="noopener noreferrer">realtimerendering.com</a></span>
          <p class="ref-note">
            Covers conservative depth-bound occlusion culling, linear-space sRGB lighting, stylized technical shading, and Christophe Schlick&rsquo;s (1994) <code>(1 &minus; |N &middot; V|)<sup>5</sup></code> Fresnel approximation (<em>Computer Graphics Forum</em>, Vol. 13, No. 3) that motivates Geometer&rsquo;s grazing rim ramp.
          </p>
        </li>
        <li>
          <span class="ref-cite">Martin E. Newell, Richard G. Newell, and Tom L. Sancha (1972). &ldquo;A Solution to the Hidden Surface Problem.&rdquo; <em>Proceedings of the ACM Annual Conference</em>.</span>
          <p class="ref-note">
            Establishes depth-sorted painter&rsquo;s ordering through pairwise XY overlap tests, plane-side checks, and explicit handling of cyclic three-polygon occlusions&mdash;the exact sorting hazard <code>mesh_illustration_visibility.cpp</code> resolves via SCC condensation.
          </p>
        </li>
        <li>
          <span class="ref-cite">Arthur B. Kahn (1962) &amp; Micha Sharir (1981). &ldquo;Topological Sorting of Large Networks,&rdquo; <em>Communications of the ACM</em>, Vol. 5, No. 11; and &ldquo;A Strong-Connectivity Algorithm and Its Applications in Data Flow Analysis,&rdquo; <em>Computers &amp; Mathematics with Applications</em>, Vol. 7, No. 1.</span>
          <p class="ref-note">
            Kahn introduces in-degree queue topological sorting of DAGs, while Sharir publishes the two-DFS strongly connected components algorithm independently discovered by S. Rao Kosaraju (1978)&mdash;the linear-time pair combined in <code>order_components()</code> and <code>respect_overlaps()</code>.
          </p>
        </li>
        <li>
          <span class="ref-cite">International Electrotechnical Commission (1999). <em>IEC 61966-2-1: Multimedia Systems and Equipment &ndash; Colour Measurement and Management &ndash; Part 2-1: Colour Management &ndash; Default RGB Colour Space &ndash; sRGB</em>.</span>
          <p class="ref-note">
            Defines the exact piecewise electro-optical transfer function (thresholds <code>0.04045</code> / <code>0.0031308</code>, slope <code>12.92</code>, offset <code>0.055</code>, exponent <code>2.4</code>) used by <code>srgb_to_linear()</code> and <code>linear_to_srgb()</code> to keep quantized toon bands evenly spaced and hue-accurate.
          </p>
        </li>
        <li>
          <span class="ref-cite">Amy Gooch, Bruce Gooch, Peter Shirley, and Elaine Cohen (1998) &amp; Adam Lake, Carl Marshall, Mark Harris, and Marc Blackstein (2000). &ldquo;A Non-Photorealistic Lighting Model for Automatic Technical Illustration,&rdquo; <em>Proceedings of SIGGRAPH &rsquo;98</em>; and &ldquo;Stylized Rendering Techniques for Scalable Real-Time 3D Animation,&rdquo; <em>Proceedings of NPAR 2000</em>.</span>
          <p class="ref-note">
            Gooch et al. demonstrate why technical illustrations keep shaded fills away from pure black so dark silhouettes and creases stay legible (mirrored by Geometer&rsquo;s <code>+0.012</code> linear shadow lift), while Lake et al. formalize stepped cel-shading bands paired with silhouette and crease inking.
          </p>
        </li>
        <li>
          <span class="ref-cite">Arnold Neumaier (1974). &ldquo;Rundungsfehleranalyse einiger Verfahren zur Summation endlicher Summen.&rdquo; <em>Zeitschrift f&uuml;r Angewandte Mathematik und Mechanik (ZAMM)</em>, Vol. 54, No. 1.</span>
          <p class="ref-note">
            Proves where Kahan&rsquo;s 1965 compensated summation drops low-order bits when a newly added summand exceeds the running total in magnitude, deriving the symmetric magnitude comparison used in <code>Area::add()</code> so coplanar base-material selection stays invariant to triangle order.
          </p>
        </li>
      </ol>
    </section>

    <section class="section">
      <div class="pager">
        <a class="btn" href="fast-hlr.html">&larr; Chapter 2: Fast Vector HLR</a>
        <a class="btn btn-primary" href="curve-fitting.html">Next: Chapter 4 &mdash; Arc &amp; B&eacute;zier Fitting &rarr;</a>
      </div>
    </section>`,
  });
}
