// @ts-check

import { pageShell } from "./pages-algo-shell.mjs";

export function renderPlanarGeometryPage(demos) {
  return pageShell({
    title: "Planar Arrangements, Offsetting, Boolean Solving & Triangulation",
    description:
      "C++ implementation deep dive into Geometer's planar_contours.cpp, planar_solve.cpp, planar_triangulate.cpp, and planar_step.cpp: half-edge arrangements, Minkowski stroke offsetting, Clipper2 batch booleans and morphological closing, Constrained Delaunay triangulation, and 2.5D STEP extrusion.",
    activeSlug: "planar",
    content: `    <section class="hero">
      <p class="eyebrow">Chapter 05 &middot; planar_contours.cpp &middot; planar_solve.cpp &middot; planar_triangulate.cpp &middot; planar_step.cpp</p>
      <h1>Planar Arrangements, Offsetting, Boolean Solving &amp; Triangulation</h1>
      <p class="lede">
        Technical illustrations are only half of what a CAD geometry kernel has to answer. Printed circuit copper
        pours, board outlines, pad-and-trace inflation, drill clearances, WebGL fill meshes, and extruded 2.5D STEP
        solids all live in the 2D Euclidean plane before they ever touch a renderer or a B-Rep kernel. Four C++17
        modules carry geometry through that entire planar lifecycle: <code>planar_contours.cpp</code> extracts nested
        faces from arbitrary intersecting linework through a half-edge arrangement, <code>planar_solve.cpp</code>
        inflates open strokes and runs batch boolean operations with morphological slit cleanup,
        <code>planar_triangulate.cpp</code> turns holed regions into zero-Steiner Constrained Delaunay triangle
        indices, and <code>planar_step.cpp</code> lifts oriented outer and hole wires into colored XCAF STEP prisms.
      </p>
    </section>

    <section class="section" aria-labelledby="planar-lab-heading">
      <div class="section-head">
        <p class="section-kicker">Toggle Lawson Delaunay flips, stroke joins &amp; half-edge arrangements &middot; 100% offline Canvas 2D</p>
        <h2 id="planar-lab-heading">Interactive Planar Geometry Lab</h2>
      </div>
      <div class="viz-shell" data-geometer-planar-lab>
        <div class="viz-toolbar">
          <div class="viz-group" role="group" aria-label="Planar algorithm mode">
            <button type="button" class="viz-btn is-active" data-ctrl="mode" data-value="triangulate">1. Holed Delaunay Triangulation</button>
            <button type="button" class="viz-btn" data-ctrl="mode" data-value="offset">2. Stroke Offset &amp; Miter Limit</button>
            <button type="button" class="viz-btn" data-ctrl="mode" data-value="arrangement">3. Half-Edge Arrangement</button>
          </div>
          <div class="viz-group">
            <label class="viz-select">Join
              <select data-ctrl="join">
                <option value="round" selected>round</option>
                <option value="miter">miter</option>
                <option value="square">square</option>
                <option value="bevel">bevel</option>
              </select>
            </label>
            <label class="viz-select">Cap
              <select data-ctrl="cap">
                <option value="round" selected>round</option>
                <option value="square">square</option>
                <option value="butt">butt</option>
              </select>
            </label>
          </div>
        </div>
        <div class="viz-stage">
          <canvas aria-label="Interactive Planar Arrangements, Stroke Offsetting, and Constrained Delaunay Triangulation demonstration"></canvas>
        </div>
        <div class="viz-controls">
          <label class="viz-check"><input type="checkbox" checked data-ctrl="delaunay"> Lawson Delaunay edge flips</label>
          <label class="viz-check"><input type="checkbox" data-ctrl="circum"> Show circumcircles</label>
          <label class="viz-check"><input type="checkbox" checked data-ctrl="construct"> Construction vertices / normals</label>
          <label class="viz-range">Radius <input type="range" min="0.2" max="1.2" step="0.05" value="0.65" data-ctrl="radius"> <span data-readout="radius">0.65 mm</span></label>
          <label class="viz-range">Miter Limit <input type="range" min="1.2" max="5.0" step="0.2" value="2.2" data-ctrl="miter"> <span data-readout="miter">2.2x</span></label>
        </div>
        <div class="viz-statusbar">
          <span data-role="stats">Initializing planar geometry lab&hellip;</span>
          <span class="viz-hint">Try toggling Lawson flips ON/OFF to watch minimum triangle angle jump on the holed flange</span>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="wasm-planar-heading">
      <div class="section-head">
        <p class="section-kicker">Runs the exact C++ planar_solve.cpp &amp; planar_triangulate.cpp bytecode</p>
        <h2 id="wasm-planar-heading">Live Browser WASM Planar Ring Solver</h2>
      </div>
      <div class="demo-strip">
        <p>
          Exercise the compiled Emscripten WebAssembly build directly on custom subject polygons, mitered or rounded
          stroke groups, morphological closing radii, shared drill cutouts, and Constrained Delaunay mesh output.
        </p>
        <a class="btn btn-primary" href="${demos.planarHref}">${demos.withWasmDemos ? "Launch Live Planar Solver &#8599;" : "WASM Planar Solver Guide &rarr;"}</a>
      </div>
    </section>

    <section class="section" aria-labelledby="planar-architecture-heading">
      <div class="section-head">
        <p class="section-kicker">CCW outer shells &middot; CW holes &middot; Deterministic binary &amp; JSON codecs</p>
        <h2 id="planar-architecture-heading">Four Planar Engines, One Topological Representation</h2>
      </div>
      <p>
        Every downstream consumer of 2D CAD geometry expects the same topological invariant: a collection of
        non-self-intersecting regions paired as counter-clockwise outer outlines and clockwise inner holes, with
        islands nested inside holes promoted to independent outer regions. Upstream inputs almost never arrive in that
        form. DXF and Gerber linework arrives as unoriented overlapping segments; PCB traces arrive as zero-width
        centerline polylines accompanied by aperture radii; keepout clearances arrive as hundreds of shared drill rings;
        and 3D STEP exporters expect closed analytical wire loops rather than triangle strips.
      </p>
      <p>
        Geometer splits that work across four focused C++17 translation units linked against <code>Clipper2</code> and,
        only at the final 3D export boundary, Open CASCADE. The three pure-2D engines carry zero OCCT dependency and
        compile cleanly into a compact browser WebAssembly module alongside native CLI, Rust, and Python targets.
      </p>

      <div class="grid grid-2">
        <article class="card">
          <p class="card-kicker">planar_contours.cpp (766 lines)</p>
          <h3>Planar Arrangement &amp; Face Extraction</h3>
          <p>
            Snaps unordered 2D segments onto an integer lattice (<code>10<sup>round_digits</sup></code>), splits every
            crossing and collinear overlap, traces minimal-turn bounded faces over a twin half-edge graph, filters
            interior shared edges for polygon union, and assigns even-odd nesting depths.
          </p>
        </article>

        <article class="card">
          <p class="card-kicker">planar_solve.cpp (1,091 lines)</p>
          <h3>Stroke Offsetting &amp; Batch Booleans</h3>
          <p>
            Inflates open stroke groups with miter, round, bevel, or square joins, executes NonZero unions,
            morphological closing cleanup, AABB-culled common subtraction, and sharp final clipping through
            <code>GMPBRQ01</code>/<code>GMPBRS01</code> binary framing and JSON ring output.
          </p>
        </article>

        <article class="card">
          <p class="card-kicker">planar_triangulate.cpp (431 lines)</p>
          <h3>Constrained Delaunay Triangulation</h3>
          <p>
            Triangulates holed <code>{outline, holes[]}</code> regions via Clipper2&rsquo;s sweep-line and Lawson
            edge-flip engine without inserting Steiner vertices, resolving every triangle back to exact
            <code>uint32_t</code> vertex indices over <code>GMTRRQ01</code>/<code>GMTRRS01</code> binary frames.
          </p>
        </article>

        <article class="card">
          <p class="card-kicker">planar_step.cpp (1,357 lines)</p>
          <h3>2.5D B-Rep Extrusion &amp; XCAF STEP</h3>
          <p>
            Parses multi-unit mixed line-and-arc contour JSON requests, optionally pre-fuses overlapping regions in 2D,
            enforces CCW/CW wire orientation, extrudes OCCT prisms with 1&nbsp;&mu;m cutout overshoot, and writes named,
            colored STEP AP214/AP242 assemblies.
          </p>
        </article>
      </div>
    </section>

    <section class="section" aria-labelledby="planar-steps-heading">
      <div class="section-head">
        <p class="section-kicker">First-principles derivations verified against C++17 &amp; Clipper2 source</p>
        <h2 id="planar-steps-heading">Five-Stage Planar Geometry Walkthrough</h2>
      </div>

      <!-- STAGE 1 -->
      <div class="algo-step">
        <h3>1. Integer Segment Noding &amp; Half-Edge Face Extraction (<code>planar_contours.cpp</code>)</h3>
        <p>
          A drawing exported from a schematic, board outline, or mechanical DXF frequently consists of raw segments
          that cross in mid-span, overlap collinearly along shared walls, or carry dangling construction stubs. Before
          any boolean or extrusion engine can reason about enclosed area, those raw edges must be turned into a
          <strong>planar straight-line graph (PSLG)</strong> whose segments intersect strictly at shared endpoints.
          <code>build_planar_contours()</code> begins by quantizing every coordinate onto a uniform integer grid of
          scale <code>S = 10<sup>round_digits</sup></code> (default <code>round_digits = 3</code>, accepted range
          <code>[0, 9]</code>) using <code>std::llround(coord * scale)</code> into 64-bit integer
          <code>IPoint { long long x, y }</code> coordinates. Any segment whose endpoints collapse onto the same
          lattice point is dropped immediately.
        </p>
        <p>
          With every endpoint snapped onto exact integers, <code>node_segments()</code> inspects every segment pair
          <code>(i, j)</code> to locate intersections and overlapping collinear spans. Instead of testing floating-point
          distances against arbitrary epsilons, <code>segments_intersect()</code> evaluates the four 2D orientation
          determinants <code>cross_value(a, b, c)</code> in extended-precision <code>long double</code> arithmetic:
          two segments cross properly when <code>o1 != o2</code> and <code>o3 != o4</code>, or touch improperly when a
          determinant vanishes and <code>point_on_segment()</code> confirms bounding-box containment. When both
          endpoints of one segment lie on the infinite line of the other (<code>collinear()</code>), every endpoint
          falling inside the opposing segment&rsquo;s span is inserted into that opposing segment&rsquo;s split set.
          For every non-collinear crossing, <code>line_intersection_point()</code> computes the exact parametric
          crossing ratio <code>t</code> along the first segment and rounds <code>a + t &middot; r</code> back onto the
          integer lattice, inserting the identical snapped vertex into both segments&rsquo;
          <code>std::set&lt;IPoint&gt;</code> split sets. Each segment&rsquo;s split points are then ordered along its
          dominant axis inside <code>less_along_segment()</code> (<code>|dx| &ge; |dy|</code> sorts along
          <code>x</code> in the sign of <code>dx</code>, otherwise along <code>y</code>), decomposed into elementary
          sub-segments, normalized lexicographically with <code>normalize_segment()</code>, and deduplicated into a
          clean undirected edge set.
        </p>

        <aside class="algo-note">
          <p class="algo-note-title">Primer: Exact Segment Crossing &amp; Half-Edge Minimal-Turn Traversal</p>
          <p>
            Given two directed segments <em>a &rarr; b</em> with displacement <em>r = b &minus; a</em> and
            <em>c &rarr; d</em> with displacement <em>s = d &minus; c</em>, their infinite lines satisfy
            <code>a + t r = c + u s</code>. Taking the 2D scalar cross product with <em>s</em> eliminates <em>u</em>
            immediately because <code>s &times; s = 0</code>:
          </p>
          <pre><code>cross(u, v)  =  u_x * v_y - u_y * v_x
o1 = sign(cross(b - a, c - a)),   o2 = sign(cross(b - a, d - a))
o3 = sign(cross(d - c, a - c)),   o4 = sign(cross(d - c, b - c))

t  =  cross(c - a, s) / cross(r, s)         // defined whenever cross(r, s) != 0
p  =  ( llround(a_x + t * r_x),  llround(a_y + t * r_y) )</code></pre>
          <p>
            Once every undirected noded segment is split into a pair of opposing half-edges <code>e = (u &rarr; v)</code>
            and <code>e.twin = (v &rarr; u)</code> (the classic Doubly-Connected Edge List, or <strong>DCEL</strong>,
            representation), sort each vertex&rsquo;s outgoing half-edges in strictly increasing polar angle
            <code>atan2(dy, dx)</code> &mdash; counter-clockwise around the vertex. When walking along an incoming
            half-edge <code>e</code> into vertex <code>v = e.to</code>, the bounded face to the <em>left</em> of
            <code>e</code> is traced by taking the tightest possible left turn at <code>v</code>. Looking backward
            along <code>e.twin</code> from <code>v</code>, sweeping <em>clockwise</em> around <code>v</code> immediately
            encounters that tightest left-turn edge without crossing any intervening spoke:
          </p>
          <pre><code>twin_pos  =  position_by_edge[e.twin]                         // index inside CCW-sorted adjacency[e.to]
next_pos  =  (twin_pos + outgoing.size() - 1) % outgoing.size()
next_edge[e]  =  outgoing[next_pos]</code></pre>
          <p>
            Notice what happens at a degree-1 dangling stub: <code>outgoing.size() == 1</code>, so
            <code>next_edge[e] == e.twin</code>. The walk turns 180&deg; back down the stub, encloses zero area, and is
            automatically stripped without a separate pruning pass.
          </p>
        </aside>

        <p>
          <code>trace_positive_faces()</code> follows <code>next_edge</code> from every unvisited half-edge until the
          cycle closes (bounded by <code>edges.size()</code> steps). Every minimal cycle in a connected planar
          embedding encloses either a bounded interior face with counter-clockwise winding and positive shoelace area
          (computed in <code>long double</code> inside <code>signed_area2()</code> and scaled by
          <code>2 &middot; scale<sup>2</sup></code>), or the single unbounded exterior face with clockwise winding and
          negative signed area. Keeping only cycles with <code>area &gt; options.area_epsilon</code> (default
          <code>10<sup>&minus;9</sup></code>) discards the exterior face and every degenerate zero-area spike in one
          test while recording each surviving face index in <code>face_by_edge[e]</code>.
        </p>
        <p>
          When <code>options.union_polygons</code> is enabled (the default), adjacent bounded faces must merge across
          their shared interior partitions rather than surviving as separate cells. In a half-edge arrangement that merge
          reduces to a one-line topological predicate: an edge lies on the true exterior or hole boundary of the union
          if and only if its left side belongs to a bounded face while its right side does not
          (<code>face_by_edge[e] &ge; 0 &amp;&amp; face_by_edge[e.twin] &lt; 0</code>). Every internal wall shared by
          two bounded faces fails this predicate on both twin half-edges and vanishes. <code>trace_boundary_rings()</code>
          sorts only those surviving boundary half-edges per vertex and traces closed loops with
          <code>choose_next_boundary_edge()</code>, picking the largest outgoing angle strictly less than
          <code>edges[e.twin].angle</code> (wrapping to <code>outgoing.back()</code> when none is smaller) so pinched
          figure-eight vertices split cleanly without crossing. Finally, <code>classify_and_sort_rings()</code> selects
          each ring&rsquo;s lexicographically minimum vertex via <code>min_point()</code>, counts how many strictly
          larger rings enclose it via half-open horizontal ray casting in <code>point_in_ring()</code>, assigns
          <code>hole = (depth % 2) == 1</code>, reverses vertices whenever needed to enforce CCW outer rings and CW
          holes, and sorts all rings deterministically by <code>(nesting_depth, hole asc, |signed_area| desc, min_point)</code>.
        </p>

        <figure class="diagram">
          <svg viewBox="0 0 920 270" role="img" aria-label="Three-stage planar arrangement pipeline: segment noding on an integer grid, twin-angle minimal left-turn traversal at a vertex, and union boundary extraction with CCW outer and CW hole classification">
            <defs>
              <marker id="c5-arr1" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" class="d-arrow" />
              </marker>
            </defs>

            <!-- Panel 1: Segment Noding -->
            <rect x="14" y="14" width="284" height="242" class="d-box" />
            <text x="30" y="36" class="d-label-accent">1. SEGMENT NODING (IPoint)</text>
            <rect x="64" y="72" width="160" height="120" fill="none" class="d-line" stroke-width="1.8" />
            <line x1="144" y1="56" x2="144" y2="208" class="d-line" stroke-width="1.8" />
            <line x1="48" y1="132" x2="240" y2="132" class="d-line" stroke-width="1.8" />
            <circle cx="64" cy="72" r="3.5" class="d-accent-dot" />
            <circle cx="224" cy="72" r="3.5" class="d-accent-dot" />
            <circle cx="224" cy="192" r="3.5" class="d-accent-dot" />
            <circle cx="64" cy="192" r="3.5" class="d-accent-dot" />
            <circle cx="144" cy="56" r="3" class="d-accent-dot" />
            <circle cx="144" cy="208" r="3" class="d-accent-dot" />
            <circle cx="48" cy="132" r="3" class="d-accent-dot" />
            <circle cx="240" cy="132" r="3" class="d-accent-dot" />
            <circle cx="144" cy="72" r="4" class="d-warn-dot" />
            <circle cx="144" cy="192" r="4" class="d-warn-dot" />
            <circle cx="64" cy="132" r="4" class="d-warn-dot" />
            <circle cx="224" cy="132" r="4" class="d-warn-dot" />
            <circle cx="144" cy="132" r="4.5" class="d-rose-dot" />
            <text x="154" y="64" class="d-sub">dangling stub</text>
            <text x="152" y="124" class="d-label-rose">p=a+t&middot;r</text>
            <text x="30" y="228" class="d-sub">Snap to 10^d grid; split at all</text>
            <text x="30" y="244" class="d-sub">crossings &amp; collinear overlaps</text>

            <!-- Panel 2: Half-Edge Next-Twin Ordering -->
            <rect x="314" y="14" width="292" height="242" class="d-box" />
            <text x="330" y="36" class="d-label-accent">2. TWIN-ANGLE NEXT TURN</text>
            <!-- Incoming edge e and its twin -->
            <line x1="366" y1="161" x2="447" y2="132" class="d-ok-stroke" stroke-width="2" marker-end="url(#c5-arr1)" />
            <line x1="452" y1="142" x2="372" y2="171" class="d-warn-stroke" stroke-width="1.8" marker-end="url(#c5-arr1)" />
            <!-- Other outgoing spokes from v=(456, 136) -->
            <line x1="456" y1="136" x2="512" y2="202" class="d-line" stroke-width="1.6" marker-end="url(#c5-arr1)" />
            <line x1="456" y1="136" x2="544" y2="121" class="d-line" stroke-width="1.6" marker-end="url(#c5-arr1)" />
            <line x1="456" y1="136" x2="418" y2="58" class="d-ok-stroke" stroke-width="2.2" marker-end="url(#c5-arr1)" />
            <!-- Clockwise sweep arc from twin to next_edge -->
            <path d="M 428 146 A 30 30 0 0 1 443 109" fill="none" class="d-rose-stroke" stroke-width="1.8" stroke-dasharray="4 3" marker-end="url(#c5-arr1)" />
            <circle cx="456" cy="136" r="4.5" class="d-accent-dot" />
            <text x="330" y="148" class="d-label-ok">e (in)</text>
            <text x="330" y="186" class="d-label-warn">e.twin</text>
            <text x="427" y="64" class="d-label-ok">next_edge</text>
            <text x="466" y="124" class="d-text">v</text>
            <text x="550" y="125" class="d-sub">e_2</text>
            <text x="518" y="205" class="d-sub">e_1</text>
            <text x="330" y="228" class="d-sub">next = (twin_pos + deg - 1) % deg</text>
            <text x="330" y="244" class="d-sub">Tightest left turn bounds face</text>

            <!-- Panel 3: Union Boundary & Holes -->
            <rect x="622" y="14" width="284" height="242" class="d-box" />
            <text x="638" y="36" class="d-label-ok">3. UNION BOUNDARY &amp; HOLES</text>
            <rect x="656" y="56" width="160" height="140" class="d-ok-box" />
            <line x1="736" y1="56" x2="736" y2="98" class="d-divider" stroke-dasharray="4 3" />
            <line x1="736" y1="154" x2="736" y2="196" class="d-divider" stroke-dasharray="4 3" />
            <rect x="704" y="98" width="64" height="56" class="d-box" />
            <rect x="704" y="98" width="64" height="56" fill="none" class="d-rose-stroke" stroke-width="2" />
            <text x="736" y="123" text-anchor="middle" class="d-label-rose">CW hole</text>
            <text x="736" y="139" text-anchor="middle" class="d-sub">depth 1</text>
            <text x="826" y="80" class="d-label-ok">CCW</text>
            <text x="826" y="95" class="d-sub">depth 0</text>
            <text x="826" y="110" class="d-sub">area &gt; 0</text>
            <text x="638" y="214" class="d-sub">Keep e iff face[e]&gt;=0, face[twin]&lt;0</text>
            <text x="638" y="230" class="d-sub">Shared internal walls cancel;</text>
            <text x="638" y="246" class="d-sub">ray parity assigns outer / hole</text>
          </svg>
          <figcaption>
            Figure 5.1 &mdash; Left: <code>node_segments()</code> snaps endpoints onto <code>10<sup>round_digits</sup></code>
            and splits every proper crossing and collinear overlap. Middle: stepping one slot clockwise from
            <code>e.twin</code> in the CCW-sorted outgoing fan traces the bounded face on the left of <code>e</code>.
            Right: filtering to half-edges with a face on only one side drops shared internal partitions and recovers
            CCW outer outlines paired with CW holes.
          </figcaption>
        </figure>
      </div>

      <!-- STAGE 2 -->
      <div class="algo-step">
        <h3>2. Stroke Offsetting: Unit Normals, Miter Limits &amp; Arc Discretization (<code>clipper.offset.cpp</code>, <code>planar_solve.cpp</code>)</h3>
        <p>
          Printed circuit traces, solder-mask dams, silkscreen strokes, and clearance keepouts begin life as open
          centerline polylines paired with a half-width <code>radius_mm</code>. Inside <code>planar_solve.cpp</code>,
          <code>offset_stroke_group()</code> validates each open path (rejecting paths with fewer than two distinct
          points after removing consecutive duplicates within <code>POINT_EPSILON_MM = 10<sup>&minus;12</sup>&nbsp;mm</code>)
          and dispatches the group to <code>Clipper2Lib::InflatePaths()</code>, which scales coordinates by
          <code>10<sup>decimal_precision</sup></code> (default <code>6</code>, giving 1&nbsp;nm integer resolution) and
          invokes <code>ClipperOffset</code>.
        </p>
        <p>
          Offsetting a polyline by signed distance <code>&delta;</code> is easy along a straight segment and treacherous
          at vertices. <code>ClipperOffset::BuildNormals()</code> first assigns each directed segment
          <code>(p<sub>k</sub> &rarr; p<sub>j</sub>)</code> its right-hand unit normal
          <code>n<sub>k</sub> = (dy / L, &minus;dx / L)</code> via <code>GetUnitNormal()</code>. For an open polyline,
          <code>OffsetOpenPath()</code> caps start vertex <code>0</code> according to <code>end_type</code>
          (<code>Butt</code> emits a straight perpendicular chord via <code>DoBevel()</code>, <code>Round</code> sweeps
          a <code>&pi;</code> semicircle via <code>DoRound()</code>, and <code>Square</code> projects the cap outward by
          <code>|&delta;|</code> via <code>DoSquare()</code>), walks forward along the <code>+&delta;&thinsp;n</code>
          flank across interior vertices <code>1..highI&minus;1</code>, negates and shifts all normals, caps the far tip
          <code>highI</code>, and walks the return flank back down to <code>1</code>. At every interior vertex
          <code>p<sub>j</sub></code> joining incoming edge <code>k</code> to outgoing edge <code>j</code>,
          <code>OffsetPoint()</code> computes two inner products between consecutive unit normals:
          <code>sin_a = n<sub>k</sub> &times; n<sub>j</sub></code> (evaluated in Clipper2 as
          <code>CrossProduct(norms[j], norms[k])</code> because its 2-vector overload computes
          <code>v1.y&middot;v2.x &minus; v2.y&middot;v1.x</code>) and
          <code>cos_a = n<sub>j</sub> &middot; n<sub>k</sub></code>.
        </p>
        <p>
          Those two scalars immediately separate concave inner corners from convex outer corners. Whenever
          <code>cos_a &gt; &minus;0.999</code> and <code>sin_a &middot; &delta; &lt; 0</code>, the corner turns
          inward (concave). Trimming two offset lines analytically at a concave corner breaks down whenever an adjacent
          segment is shorter than <code>|&delta;|</code>, because the local intersection migrates past the next vertex
          and flips orientation. <code>ClipperOffset</code> sidesteps that failure mode cleanly: at every concave
          vertex it emits three points &mdash; <code>p<sub>j</sub> + &delta; n<sub>k</sub></code>, the original vertex
          <code>p<sub>j</sub></code> itself, and <code>p<sub>j</sub> + &delta; n<sub>j</sub></code> &mdash; deliberately
          forming a tiny negative-winding loop. When <code>ExecuteInternal()</code> finishes by running every raw offset
          contour through <code>Clipper64</code> with <code>ClipType::Union</code> and <code>FillRule::Positive</code>
          (or <code>FillRule::Negative</code> for reversed closed groups), every concave self-crossing and over-shrunk
          path reversal dissolves automatically.
        </p>

        <aside class="algo-note">
          <p class="algo-note-title">Primer: Miter Bisector, Miter-Limit Cutoff &amp; Round-Join Step Count</p>
          <p>
            At a convex outer corner <em>p<sub>j</sub></em> where incoming normal <em>n<sub>k</sub></em> meets outgoing
            normal <em>n<sub>j</sub></em> (both unit vectors, with <code>cos_a = n_k &middot; n_j</code>), the two
            offset lines lie at perpendicular distance &delta; from <em>p<sub>j</sub></em> along
            <em>n<sub>k</sub></em> and <em>n<sub>j</sub></em>. By symmetry, their intersection lies on the angle
            bisector direction <code>n_k + n_j</code> at <code>p_miter = p_j + q (n_k + n_j)</code>. Projecting the
            displacement onto <em>n<sub>k</sub></em> must equal &delta;:
          </p>
          <pre><code>(q * (n_k + n_j)) &middot; n_k  =  q * (1 + cos_a)  =  delta    =&gt;    q  =  delta / (1 + cos_a)
p_miter  =  p_j  +  (delta / (1 + cos_a)) * (n_k + n_j)</code></pre>
          <p>
            How far does that miter tip spike out from <em>p<sub>j</sub></em>? Since
            <code>||n_k + n_j||<sup>2</sup> = 2 + 2 cos_a</code>, the spike distance is
            <code>d_miter = |delta| * sqrt(2 / (1 + cos_a))</code>, which diverges to infinity as the corner folds
            into a hairpin (<code>cos_a &rarr; &minus;1</code>). Requiring <code>d_miter &le; M &middot; |delta|</code>
            for a caller-supplied <code>miter_limit = M</code> (default <code>2.0</code>) yields an exact dot-product
            threshold with zero square roots or inverse cosines:
          </p>
          <pre><code>sqrt(2 / (1 + cos_a))  &le;  M    &lt;=&gt;    cos_a  &ge;  (2 / M^2) - 1
// clipper.offset.cpp: temp_lim_ = 2.0 / (M * M);  if (cos_a &gt; temp_lim_ - 1) DoMiter(); else DoSquare();</code></pre>
          <p>
            When <code>cos_a &le; temp_lim_ &minus; 1</code>, Clipper2 falls back to <code>DoSquare()</code>, truncating
            the spike with a flat cap tangent at distance <code>|&delta;|</code> along the average bisector rather than
            cutting all the way back to the bevel chord <code>[p_j + &delta; n_k, p_j + &delta; n_j]</code>. For
            <code>JoinType::Round</code> and <code>EndType::Round</code>, Clipper2 approximates circular arcs of radius
            <code>r = |&delta;|</code> by inscribed regular chords whose maximum radial sagitta stays within
            <code>arcTol</code> (defaulting to <code>r &middot; arc_const = r / 500</code> when
            <code>arc_tolerance_mm == 0</code>). A chord subtending angle <code>&theta; = 2&pi; / N</code> has sagitta
            <code>r (1 &minus; cos(&theta; / 2)) &le; arcTol</code>, yielding the full-circle step count:
          </p>
          <pre><code>steps_per_360  =  min( pi / acos(1 - arcTol / r),  r * pi )
step_count     =  ceil( (steps_per_360 / (2 * pi)) * |turn_angle| )</code></pre>
          <p>
            Inside <code>DoRound()</code>, <code>ClipperOffset</code> precomputes a single rotation pair
            <code>(step_cos_, step_sin_)</code> for the group and rotates the offset vector incrementally across
            <code>step_count &minus; 1</code> interior steps, avoiding per-vertex trigonometric calls.
          </p>
        </aside>
      </div>

      <!-- STAGE 3 -->
      <div class="algo-step">
        <h3>3. Batch Boolean Solving, <code>PolyTreeD</code> Nesting &amp; Morphological Cleanup (<code>planar_solve.cpp</code>)</h3>
        <p>
          A single mechanical gasket, sheet-metal bracket profile, or PCB layer rarely finishes with one union. A
          mechanical mounting plate might combine slotted flanges, offset clearances, and shared fastener cutouts before
          clipping to an enclosure envelope, while a PCB copper pour merges explicit polygon zones with several
          width-grouped stroke bundles, seals sub-micron hairline cracks between touching pads, subtracts local thermal
          reliefs together with hundreds of shared drill and via keepouts, and finally clips the surviving copper back
          inside the board outline. Running each boolean separately across an
          IPC or WASM boundary would pay serialization and polygon-conversion overhead on every step, so
          <code>solve_planar_batch()</code> executes an entire batch of independent <code>PlanarSolveJob</code> workloads
          against shared <code>common_subtract_rings</code> and <code>final_clip_rings</code> in one pass, framed by
          the binary protocol headers <code>GMPBRQ01</code> (request) and <code>GMPBRS01</code> (response) at
          <code>FORMAT_VERSION = 2</code>, with JSON ring export at 17 significant digits.
        </p>
        <p>
          Inside <code>solve_job()</code>, each <code>PlanarSolveStrokeGroup</code> is first inflated via
          <code>offset_stroke_group()</code> and immediately self-unioned with <code>ClipType::Union</code> under
          <code>FillRule::NonZero</code> so its overlapping caps and crossings collapse before joining
          <code>job.subject_rings</code>. The combined subject rings then run through a single
          <code>Clipper2Lib::ClipperD(options.decimal_precision)</code> union producing a hierarchical
          <code>PolyTreeD</code>. Rather than flattening that tree back to an unstructured bag of rings and redoing
          ray-casting parity tests, <code>regions_from_tree()</code> walks the tree recursively inside
          <code>append_poly_path_region()</code>: every even-depth polygon becomes a CCW
          <code>PlanarSolveRegion::outline</code>, each direct odd-depth child becomes a CW entry in
          <code>region.holes</code>, and every grandchild (a solid island sitting inside a hole) recurses as its own
          top-level region.
        </p>
        <p>
          Before subtracting cutouts, <code>solve_job()</code> applies optional morphological slit cleanup whenever
          <code>options.cleanup_radius_mm &gt; 0</code>. It then assembles the subtraction set. Rather than feeding
          thousands of distant board-wide drill holes into every small copper island&rsquo;s boolean solve,
          <code>common_subtract_rings_for_job()</code> computes the 2D axis-aligned bounding box of the prepared subject
          regions, expands it by
          <code>margin = max(0.001, max(job.common_subtract_filter_margin_mm, options.cleanup_radius_mm))</code>, and
          retains only shared rings whose bounding boxes overlap that padded envelope (controlled by the
          <code>JOB_FILTER_COMMON_SUBTRACT_BY_BOUNDS</code> flag). The union of local and filtered common subtract rings
          is removed with <code>ClipType::Difference</code>, followed by a second <code>cleanup_regions()</code> pass.
          Finally, when <code>JOB_CLIP_TO_FINAL_RINGS</code> is set and <code>final_clip_rings</code> is non-empty,
          <code>solve_job()</code> clips the result with <code>ClipType::Intersection</code> using a local options copy
          with <code>cleanup_radius_mm = 0.0</code> &mdash; deliberately bypassing morphological dilation so the final
          board-edge trim stays crisp to the nanometer grid.
        </p>

        <aside class="algo-note">
          <p class="algo-note-title">Primer: Mathematical Morphology &amp; Corner-Preserving Slit Closing</p>
          <p>
            When two CAD primitives abut along an oblique arc or rotated pad, decimal rounding frequently leaves a
            <code>1&ndash;5&nbsp;&mu;m</code> sliver gap or pinhole between them that creates manufacturing acid traps
            and breaks downstream B-Rep extrusion. In Jean Serra&rsquo;s <strong>mathematical morphology</strong>, the
            <strong>closing</strong> of a planar set <em>X</em> by a structuring element <em>B<sub>r</sub></em> of
            radius <em>r</em> is defined as dilation (Minkowski sum) followed by erosion (Minkowski difference):
          </p>
          <pre><code>close(X, r)  =  (X &oplus; B_r) &ominus; B_r      // inflate(+r), then deflate(-r)</code></pre>
          <p>
            During the <code>+r</code> inflation pass, opposing walls separated by less than <code>2r</code> collide and
            fuse into one continuous solid; during the subsequent <code>&minus;r</code> deflation pass, exterior walls
            retreat back to their original positions while the fused bridge stays closed. On its own, however, polygonal
            closing with a finite miter limit (<code>cleanup_miter_limit = 2.0</code>) slightly bevels or squares off
            acute exterior vertices during the <code>+r</code> step, so the <code>&minus;r</code> return pass cannot
            fully restore sharp outward tips. <code>cleanup_regions()</code> solves that artifact in one line by taking
            the boolean union of the original geometry with its closed image:
          </p>
          <pre><code>cleaned  =  exact  &cup;  InflatePaths(InflatePaths(exact, +r, Miter, Polygon), -r, Miter, Polygon)</code></pre>
          <p>
            Because closing is extensive on smooth regions yet can clip sharp tips under a miter clamp, uniting
            <code>exact &cup; closed</code> keeps every microscopic slit sealed while guaranteeing that no acute
            original corner ever shrinks.
          </p>
        </aside>

        <figure class="diagram">
          <svg viewBox="0 0 920 278" role="img" aria-label="Left: ClipperOffset convex corner geometry comparing miter bisector, square miter-limit clamp, bevel chord, and round arc. Right: planar_solve.cpp batch boolean pipeline from strokes through morphological closing, AABB-filtered difference, and sharp final intersection">
            <defs>
              <marker id="c5-arr2" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" class="d-arrow" />
              </marker>
            </defs>

            <!-- Left Panel: Offset Join Geometry -->
            <rect x="14" y="14" width="440" height="250" class="d-box" />
            <text x="30" y="36" class="d-label-accent">OFFSET JOIN GEOMETRY (ClipperOffset)</text>

            <!-- Centerline corner -->
            <polyline points="144,224 188,162 232,224" fill="none" class="d-line" stroke-width="2" />
            <!-- Offset parallel flanks -->
            <line x1="106" y1="197" x2="150" y2="135" class="d-ok-stroke" stroke-width="2" />
            <line x1="270" y1="197" x2="226" y2="135" class="d-ok-stroke" stroke-width="2" />
            <!-- Miter extensions to spike -->
            <line x1="150" y1="135" x2="188" y2="82" class="d-rose-stroke" stroke-width="1.6" stroke-dasharray="5 3" />
            <line x1="226" y1="135" x2="188" y2="82" class="d-rose-stroke" stroke-width="1.6" stroke-dasharray="5 3" />
            <!-- Bevel chord -->
            <line x1="150" y1="135" x2="226" y2="135" class="d-divider" stroke-dasharray="4 3" />
            <!-- Round arc (center (188,162), radius 46) -->
            <path d="M 150 135 A 46 46 0 0 1 226 135" fill="none" class="d-ok-stroke" stroke-width="2.2" />
            <!-- Square clamp cap tangent at apex (188,116) -->
            <line x1="164" y1="116" x2="212" y2="116" class="d-bez-stroke" stroke-width="2.2" />
            <!-- Normals from p_j -->
            <line x1="188" y1="162" x2="152" y2="137" class="d-warn-stroke" stroke-width="1.6" marker-end="url(#c5-arr2)" />
            <line x1="188" y1="162" x2="224" y2="137" class="d-warn-stroke" stroke-width="1.6" marker-end="url(#c5-arr2)" />
            <!-- Dots -->
            <circle cx="188" cy="162" r="4" class="d-accent-dot" />
            <circle cx="150" cy="135" r="3.5" class="d-ok-dot" />
            <circle cx="226" cy="135" r="3.5" class="d-ok-dot" />
            <circle cx="188" cy="82" r="4" class="d-rose-dot" />
            <!-- Leader for Round arc -->
            <line x1="138" y1="103" x2="167" y2="119" class="d-divider" />

            <!-- Labels (verified clear of all geometry) -->
            <text x="198" y="81" class="d-label-rose">Miter: p + q(n_k + n_j)</text>
            <text x="220" y="114" class="d-sub">Square clamp (cos_a &le; 2/M&sup2;-1)</text>
            <text x="30" y="102" class="d-label-ok">Round (arcTol)</text>
            <text x="30" y="138" class="d-sub">Bevel chord</text>
            <text x="122" y="160" text-anchor="end" class="d-label-warn">r &middot; n_k</text>
            <text x="254" y="160" class="d-label-warn">r &middot; n_j</text>
            <text x="188" y="192" text-anchor="middle" class="d-text">p_j</text>
            <text x="30" y="248" class="d-sub">q = &delta;/(1 + n_k&middot;n_j) &middot; steps/360 = min(&pi;/acos(1-tol/r), r&pi;)</text>

            <!-- Right Panel: Batch Boolean Pipeline -->
            <rect x="468" y="14" width="438" height="250" class="d-box" />
            <text x="484" y="36" class="d-label-ok">BATCH BOOLEAN PIPELINE (planar_solve.cpp)</text>

            <!-- Row 1 -->
            <rect x="484" y="48" width="184" height="38" class="d-host" />
            <text x="576" y="64" text-anchor="middle" class="d-text">Subjects + Strokes</text>
            <text x="576" y="78" text-anchor="middle" class="d-sub">InflatePaths + self-Union</text>
            <line x1="668" y1="67" x2="698" y2="67" class="d-line" marker-end="url(#c5-arr2)" />
            <rect x="700" y="48" width="190" height="38" class="d-ok-box" />
            <text x="795" y="64" text-anchor="middle" class="d-text">Union (NonZero)</text>
            <text x="795" y="78" text-anchor="middle" class="d-sub">PolyTreeD &rarr; {outer, holes}</text>

            <line x1="795" y1="86" x2="795" y2="102" class="d-line" marker-end="url(#c5-arr2)" />

            <!-- Row 2 -->
            <rect x="484" y="104" width="406" height="38" class="d-accent-box" />
            <text x="687" y="120" text-anchor="middle" class="d-text">Morphological Closing (if cleanup_radius_mm &gt; 0)</text>
            <text x="687" y="134" text-anchor="middle" class="d-sub">exact &cup; deflate(inflate(exact, +r), -r) &middot; seals &lt;2r slits</text>

            <line x1="687" y1="142" x2="687" y2="158" class="d-line" marker-end="url(#c5-arr2)" />

            <!-- Row 3 -->
            <rect x="484" y="160" width="406" height="38" class="d-warn-box" />
            <text x="687" y="176" text-anchor="middle" class="d-text">Difference: subject &minus; (local &cup; AABB-filtered common)</text>
            <text x="687" y="190" text-anchor="middle" class="d-sub">pad = max(1 &mu;m, filter_margin, cleanup_r) + cleanup pass</text>

            <line x1="687" y1="198" x2="687" y2="214" class="d-line" marker-end="url(#c5-arr2)" />

            <!-- Row 4 -->
            <rect x="484" y="216" width="406" height="38" class="d-ok-box" />
            <text x="687" y="232" text-anchor="middle" class="d-text">Final Clip: Intersection (cleanup_radius_mm = 0)</text>
            <text x="687" y="246" text-anchor="middle" class="d-sub">CCW outlines, CW holes &amp; net area_mm2 (GMPBRS01)</text>
          </svg>
          <figcaption>
            Figure 5.2 &mdash; Left: convex corner join constructions in <code>ClipperOffset</code> showing the miter
            bisector tip, the <code>DoSquare()</code> clamp when <code>cos_a &le; 2/M<sup>2</sup> &minus; 1</code>, the
            bevel chord, and the sagitta-bounded round arc. Right: the per-job boolean sequence inside
            <code>solve_job()</code>.
          </figcaption>
        </figure>
      </div>

      <!-- STAGE 4 -->
      <div class="algo-step">
        <h3>4. Sweep-Line Hole Bridging &amp; Constrained Delaunay Triangulation (<code>planar_triangulate.cpp</code>, <code>clipper.triangulation.cpp</code>)</h3>
        <p>
          GPU shaders, hit-testing engines, and finite-element post-processors cannot rasterize arbitrary holed
          polygons directly; they consume indexed triangle lists. Ear-clipping triangulators (such as Earcut) run fast
          on simple outlines, yet they frequently emit needle-thin slivers across concave bays and require separate
          bridge-cutting passes to attach inner holes. Inside <code>planar_triangulate.cpp</code>, Geometer delegates
          region triangulation to Clipper2&rsquo;s <strong>Constrained Delaunay Triangulation (CDT)</strong> solver
          (<code>Clipper2Lib::Triangulate(input_paths, decimal_precision, triangles, true)</code>), exposed over the
          compact <code>GMTRRQ01</code>/<code>GMTRRS01</code> binary protocol at <code>FORMAT_VERSION = 1</code>.
        </p>
        <p>
          A critical requirement for WebGL and CAD mesh consumers is <strong>zero-Steiner index stability</strong>:
          callers already hold a flat merged vertex buffer <code>[outline, hole_0, hole_1, ...]</code> and want raw
          <code>uint32_t</code> triangle index triples referencing those exact vertices without duplicating or
          reordering coordinates. Before calling Clipper2, <code>triangulate_region()</code> quantizes every input
          vertex at <code>10<sup>decimal_precision</sup></code> (default <code>6</code>, valid range <code>[0, 8]</code>)
          and populates an <code>std::unordered_map&lt;PointKey, uint32_t, PointKeyHash&gt;</code> mixing the two 64-bit
          keys with a 64-bit mixing multiplier (<code>1469598103934665603ull</code>) and golden-ratio constant
          (<code>0x9e3779b97f4a7c15ull</code>). Because Constrained Delaunay triangulation introduces no new interior
          vertices, every vertex emitted by Clipper2 hashes straight back to its original flat buffer index.
        </p>
        <p>
          Inside <code>clipper.triangulation.cpp</code>, <code>Delaunay::Execute()</code> constructs the triangulation
          in four distinct phases over scaled 64-bit integer coordinates. First, <code>AddPath()</code> locates every
          local extremum in <code>y</code> via <code>FindLocMinIdx()</code>, strips zero-area collinear spikes, and
          splits every outline and hole contour into fixed boundary edges tagged either <code>EdgeKind::ascend</code>
          (left bound, fill on the right) or <code>EdgeKind::descend</code> (right bound), marking concave local minima
          with <code>innerLM = true</code>. Checking whether the globally lowermost vertex is flagged
          <code>innerLM</code> immediately detects inverted input winding and normalizes all flags and edge kinds in
          linear time. Second, edges are sorted by left endpoint <code>vL-&gt;pt.x</code> so
          <code>FixupEdgeIntersects()</code> can sweep-prune intersection checks: if integer scaling introduced a
          sub-unit rounding crossing (squared shortest vertex-to-segment distance <code>d &le; 1.0</code>),
          <code>RemoveIntersection()</code> splits the edge cleanly at the nearest endpoint, whereas any genuine
          self-intersection (<code>d &gt; 1.0</code>) aborts with <code>TriangulateResult::paths_intersect</code>.
          Vertices are then sorted in descending <code>y</code> (<code>VertexListSort</code>, bottom-to-top in
          Clipper2&rsquo;s Y-down convention) so <code>MergeDupOrCollinearVertices()</code> can weld coincident points
          and split overlapping collinear fixed edges.
        </p>
        <p>
          Third, the sweep marches in descending <code>y</code> through the sorted vertices while maintaining an Active
          Edge List (<code>firstActive</code>). Whenever the sweep encounters a reflex trough or hole cusp flagged
          <code>innerLM</code>, <code>CreateInnerLocMinLooseEdge()</code> scans the already-active edges spanning
          <code>xAbove</code> behind the sweep line (<code>e-&gt;vB-&gt;pt.y &ge; yAbove</code>) and inserts a single
          interior <code>EdgeKind::loose</code> bridge diagonal to
          the closest visible vertex without crossing any active edge &mdash; connecting every hole cleanly into the
          surrounding monotone pocket. <code>DoTriangulateLeft()</code> and <code>DoTriangulateRight()</code> then fan
          triangles along left- and right-turning active chains, creating interior <code>EdgeKind::loose</code>
          diagonals as needed and pushing every loose diagonal onto <code>pendingDelaunayStack</code>. Fixed contour
          and hole edges retire from the active list as soon as their single interior triangle (<code>triA</code>) is
          attached; loose interior diagonals retire only after both adjacent triangles (<code>triA</code> and
          <code>triB</code>) exist. Fourth, once the sweep produces a complete valid triangulation of the holed domain,
          <code>Execute()</code> drains <code>pendingDelaunayStack</code> through <code>ForceLegal()</code>, applying
          <strong>Lawson diagonal flips</strong> until every loose interior edge satisfies the Delaunay empty
          circumcircle criterion while every fixed outer and hole boundary edge remains untouched.
        </p>

        <aside class="algo-note">
          <p class="algo-note-title">Primer: The Lifted-Paraboloid InCircle Test &amp; Lawson Edge-Flip Termination</p>
          <p>
            Consider two triangles <code>(A, v_L, v_R)</code> and <code>(B, v_R, v_L)</code> sharing a loose interior
            diagonal <code>(v_L, v_R)</code>. Lifting any planar point <code>(x, y)</code> vertically onto the unit
            paraboloid <code>(x, y, x<sup>2</sup> + y<sup>2</sup>)</code> in 3D maps every planar circle onto the
            intersection of the paraboloid with an inclined plane: points inside the circle lie <em>below</em> the
            plane passing through the lifted triangle <code>(A, v_L, v_R)</code>, while points outside lie
            <em>above</em> it. Shifting the origin to <em>D = B</em> turns that 3D half-space test into the 3&times;3
            determinant evaluated by <code>InCircleTest(A, v_L, v_R, B)</code>:
          </p>
          <pre><code>           | A_x - B_x    A_y - B_y    (A_x - B_x)^2 + (A_y - B_y)^2 |
InCircle = | L_x - B_x    L_y - B_y    (L_x - B_x)^2 + (L_y - B_y)^2 |
           | R_x - B_x    R_y - B_y    (R_x - B_x)^2 + (R_y - B_y)^2 |</code></pre>
          <p>
            Whenever <em>B</em> lies strictly inside the circumcircle of <code>(A, v_L, v_R)</code> (verified against
            the triangle&rsquo;s orientation sign via <code>RightTurning()</code>), the diagonal
            <code>(v_L, v_R)</code> is illegal &mdash; and geometrically the quad <code>(A, v_L, B, v_R)</code> is
            guaranteed to be strictly convex, so replacing diagonal <code>(v_L, v_R)</code> with <code>(A, B)</code>
            always produces two valid non-overlapping triangles. <code>ForceLegal()</code> updates the shared edge
            endpoints and triangle adjacency pointers and pushes any loose outer edges of the quad back onto
            <code>pendingDelaunayStack</code>.
          </p>
          <p>
            Why can this stack never cycle? By <strong>Lawson&rsquo;s theorem (1977)</strong>, every legal diagonal
            flip strictly increases the smallest of the six interior angles in the quadrilateral (equivalently, it
            strictly lowers the piecewise-linear lifted surface over the paraboloid). Because there are only finitely
            many triangulations of a fixed vertex set and the sorted vector of all triangle angles rises strictly
            lexicographically on every flip, the stack terminates at the Constrained Delaunay Triangulation &mdash;
            maximizing the minimum triangle angle across the entire holed region without ever moving a fixed boundary
            edge.
          </p>
        </aside>
      </div>

      <!-- STAGE 5 -->
      <div class="algo-step">
        <h3>5. Lifting Planar Regions to Exact 2.5D STEP B-Rep Solids (<code>planar_step.cpp</code>)</h3>
        <p>
          Once planar contours have been solved and validated in 2D, mechanical assemblies, PCB copper stackups, and
          enclosure gaskets often need exact analytical 3D solids rather than triangle meshes.
          <code>planar_step.cpp</code> bridges that divide, translating a planar STEP JSON request document into a
          multi-body STEP AP214/AP242 file via Open CASCADE&rsquo;s B-Rep and XCAF frameworks.
          Input coordinates and dimensions accept millimeters, nanometers (<code>10<sup>&minus;6</sup>&nbsp;mm</code>),
          mils (<code>0.0254&nbsp;mm</code>), or inches (<code>25.4&nbsp;mm</code>), and rings may arrive either as
          explicit <code>points[]</code>/<code>segments[]</code> arrays or as <code>GeomContour</code>
          start-plus-segments paths mixing straight lines with true circular arcs. Whenever a body sets
          <code>fuse_regions: true</code>, <code>fuse_region_set()</code> samples any arc segments at
          <code>max(2, ceil(|sweep| / (&pi; / 16)))</code> chords (at most 11.25&deg; per step), orients outer loops
          CCW and hole loops CW, invokes <code>solve_planar_batch()</code> at <code>decimal_precision = 6</code>, and
          hands the clean merged <code>PlanarSolveRegion</code>s back to the B-Rep builder.
        </p>
        <p>
          Building a valid Open CASCADE solid from a holed planar region depends on exact analytical curve construction
          and strict wire orientation. Inside <code>build_wire()</code>, each edge on plane <code>z = z_mm</code> is
          created either as a linear <code>BRepBuilderAPI_MakeEdge(gp_Pnt, gp_Pnt)</code> or, for circular arcs, by
          resolving the exact midpoint on the circle (inferring the center from radius and sweep direction via
          <code>infer_arc_center()</code> when omitted) and constructing a true analytical circular edge through
          <code>GC_MakeArcOfCircle(start, mid, end)</code>. After assembling the closed <code>TopoDS_Wire</code>,
          <code>build_wire()</code> evaluates <code>ring_signed_area()</code> and calls <code>wire-&gt;Reverse()</code>
          whenever an outer wire has negative area or a hole wire has positive area. <code>build_region_prism()</code>
          then builds a planar <code>TopoDS_Face</code> from the CCW outer wire via
          <code>BRepBuilderAPI_MakeFace(outer)</code>, punches every CW inner wire through
          <code>face_maker.Add(hole_wire)</code>, and extrudes the resulting holed face vertically by
          <code>gp_Vec(0.0, 0.0, thickness_mm)</code> (default <code>0.035&nbsp;mm</code>, standard 1&nbsp;oz copper
          thickness) using <code>BRepPrimAPI_MakePrism</code>.
        </p>
        <p>
          If the body also declares 3D <code>cutouts</code> &mdash; such as through-board mounting slots or shared
          drills applied across multiple regions &mdash; <code>build_cutouts_compound()</code> extrudes each cutout
          prism slightly taller than the host body (starting at <code>z_mm &minus; 0.001</code> with height
          <code>thickness_mm + 0.002</code>) and subtracts the compound via <code>BRepAlgoAPI_Cut</code>. Finally,
          <code>write_step_file()</code> attaches every body&rsquo;s <code>TopoDS_Compound</code> to an
          <code>XCAF</code> <code>TDocStd_Document</code> through <code>XCAFDoc_ShapeTool::AddShape()</code>, binds its
          part name via <code>TDataStd_Name::Set()</code>, converts its <code>#RRGGBB</code> or <code>#AARRGGBB</code>
          hex string into an RGB <code>Quantity_Color</code> applied to both <code>XCAFDoc_ColorSurf</code> and
          <code>XCAFDoc_ColorGen</code> via <code>XCAFDoc_ColorTool::SetColor()</code>, and writes the finished STEP
          document with <code>STEPCAFControl_Writer</code> in color-and-name mode.
        </p>

        <aside class="algo-note">
          <p class="algo-note-title">Primer: B-Rep Face Winding &amp; Why Cutout Tools Overshoot by 1&nbsp;&mu;m</p>
          <p>
            In Open CASCADE&rsquo;s boundary representation, a planar face bounded by an outer wire inherits its
            surface normal from the right-hand curl of that wire: a counter-clockwise outer wire on plane
            <code>z = z_mm</code> produces a <code>+Z</code> normal, placing interior material to the <em>left</em> of
            every directed outer edge. When an inner hole wire is added via <code>face_maker.Add(hole_wire)</code>, its
            edges must likewise keep face material on their left &mdash; which means the hole must wind
            <strong>clockwise</strong> around the void. Supplying a CCW hole wire inverts the face&rsquo;s topological
            complement, causing <code>BRepPrimAPI_MakePrism</code> to extrude an inverted inside-out shell or fail
            validation.
          </p>
          <p>
            A related B-Rep hazard appears during <code>BRepAlgoAPI_Cut(region_shape, cuts)</code>. If a cutout prism
            starts at the exact same <code>z_mm</code> and ends at the exact same <code>z_mm + thickness_mm</code> as
            the target plate, the top and bottom cap planes of tool and target are <strong>coplanar</strong>. Surface-surface
            intersection solvers must then resolve overlapping planar faces across tolerance boundaries, frequently
            leaving sliver faces or failing to split edges cleanly. Extending every cutout tool by
            <code>&minus;1&nbsp;&mu;m</code> below and <code>+1&nbsp;&mu;m</code> above
            (<code>z_mm &minus; 0.001</code>, height <code>thickness_mm + 0.002</code>) turns every cap meeting into a
            clean transverse plane-cylinder or plane-plane crossing with zero ambiguity.
          </p>
        </aside>

        <figure class="diagram">
          <svg viewBox="0 0 920 276" role="img" aria-label="Left: Lawson diagonal flip inside ForceLegal resolving a non-Delaunay quad into an empty-circumcircle Constrained Delaunay triangulation. Right: 2.5D B-Rep prism extrusion with CCW outer wire, CW hole wire, 1 um cutout overshoot, and XCAF STEP export">
            <defs>
              <marker id="c5-arr3" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" class="d-arrow" />
              </marker>
            </defs>

            <!-- Left Panel: Lawson Edge Flip -->
            <rect x="14" y="14" width="466" height="248" class="d-box" />
            <text x="30" y="36" class="d-label-accent">LAWSON FLIP ON LOOSE DIAGONAL (ForceLegal)</text>

            <!-- Before flip: Non-Delaunay quad + circumcircle enclosing B -->
            <circle cx="134" cy="126" r="54" fill="none" class="d-rose-stroke" stroke-width="1.5" stroke-dasharray="5 3" />
            <polygon points="134,72 85,149 134,168 183,149" fill="none" class="d-line" stroke-width="1.8" />
            <line x1="85" y1="149" x2="183" y2="149" class="d-rose-stroke" stroke-width="2.2" />
            <circle cx="134" cy="72" r="3.8" class="d-accent-dot" />
            <circle cx="85" cy="149" r="3.8" class="d-accent-dot" />
            <circle cx="183" cy="149" r="3.8" class="d-accent-dot" />
            <circle cx="134" cy="168" r="4.2" class="d-rose-dot" />
            <text x="134" y="62" text-anchor="middle" class="d-text">A</text>
            <text x="74" y="153" text-anchor="end" class="d-text">v_L</text>
            <text x="193" y="153" text-anchor="start" class="d-text">v_R</text>
            <text x="134" y="196" text-anchor="middle" class="d-label-rose">B (inside)</text>
            <text x="134" y="216" text-anchor="middle" class="d-label-rose">InCircle(A,v_L,v_R,B) &gt; 0</text>
            <text x="134" y="232" text-anchor="middle" class="d-sub">Illegal loose diagonal</text>

            <!-- Flip transition arrow -->
            <line x1="214" y1="128" x2="258" y2="128" class="d-ok-stroke" stroke-width="2" marker-end="url(#c5-arr3)" />
            <text x="236" y="118" text-anchor="middle" class="d-label-ok">FLIP</text>

            <!-- After flip: Legal Delaunay quad + empty circumcircle -->
            <circle cx="372" cy="120" r="49" fill="none" class="d-ok-stroke" stroke-width="1.5" stroke-dasharray="5 3" />
            <polygon points="362,72 313,149 362,168 411,149" fill="none" class="d-line" stroke-width="1.8" />
            <line x1="362" y1="72" x2="362" y2="168" class="d-ok-stroke" stroke-width="2.4" />
            <circle cx="362" cy="72" r="3.8" class="d-ok-dot" />
            <circle cx="313" cy="149" r="3.8" class="d-ok-dot" />
            <circle cx="411" cy="149" r="3.8" class="d-ok-dot" />
            <circle cx="362" cy="168" r="3.8" class="d-ok-dot" />
            <text x="362" y="62" text-anchor="middle" class="d-text">A</text>
            <text x="303" y="153" text-anchor="end" class="d-text">v_L</text>
            <text x="428" y="153" text-anchor="start" class="d-text">v_R</text>
            <text x="362" y="190" text-anchor="middle" class="d-text">B</text>
            <text x="362" y="216" text-anchor="middle" class="d-label-ok">Empty circumcircle</text>
            <text x="362" y="232" text-anchor="middle" class="d-sub">Fixed edges never flip</text>

            <text x="30" y="252" class="d-sub">No Steiner points &rarr; exact uint32 [outline, holes...] indices</text>

            <!-- Right Panel: 2.5D B-Rep Prism Lifting -->
            <rect x="494" y="14" width="412" height="248" class="d-box" />
            <text x="510" y="36" class="d-label-ok">2.5D B-REP PRISM &amp; XCAF STEP (planar_step.cpp)</text>

            <!-- Extrusion vector -->
            <line x1="518" y1="192" x2="518" y2="152" class="d-ok-stroke" stroke-width="1.8" marker-end="url(#c5-arr3)" />
            <text x="504" y="176" class="d-label-ok">t</text>

            <!-- Bottom footprint & side walls -->
            <polygon points="536,192 696,192 752,146 592,146" class="d-box-2" stroke-dasharray="4 3" />
            <polygon points="536,148 696,148 696,192 536,192" class="d-host" />
            <polygon points="696,148 752,102 752,146 696,192" class="d-host" />
            <!-- Top face (CCW outer) -->
            <polygon points="536,148 696,148 752,102 592,102" class="d-ok-box" />
            <!-- CW Through-hole on top face -->
            <ellipse cx="628" cy="125" rx="22" ry="11" class="d-box" />
            <ellipse cx="628" cy="125" rx="22" ry="11" fill="none" class="d-rose-stroke" stroke-width="1.8" />
            <!-- Oversized cutout tool prism on right side -->
            <rect x="692" y="96" width="24" height="104" fill="none" class="d-warn-stroke" stroke-width="1.6" stroke-dasharray="4 3" />
            <ellipse cx="704" cy="96" rx="12" ry="5" fill="none" class="d-warn-stroke" stroke-width="1.5" />
            <ellipse cx="704" cy="200" rx="12" ry="5" fill="none" class="d-warn-stroke" stroke-width="1.5" />

            <!-- Right-column annotations (x >= 764, fully clear of prism ending at 752) -->
            <text x="766" y="76" class="d-label-ok">Outer: CCW (+Z)</text>
            <text x="766" y="93" class="d-label-rose">Hole: CW (void)</text>
            <text x="766" y="118" class="d-label-warn">Cutout overshoot:</text>
            <text x="766" y="133" class="d-sub">z_0 = z - 1 &mu;m</text>
            <text x="766" y="147" class="d-sub">dz  = t + 2 &mu;m</text>
            <text x="766" y="172" class="d-label-accent">XCAF STEP Export:</text>
            <text x="766" y="187" class="d-sub">ShapeTool + Name</text>
            <text x="766" y="201" class="d-sub">ColorSurf/ColorGen</text>

            <text x="510" y="232" class="d-sub">MakeFace(CCW outer).Add(CW hole) &rarr; MakePrism(0, 0, t)</text>
            <text x="510" y="248" class="d-sub">BRepAlgoAPI_Cut &rarr; STEPCAFControl_Writer (AP214/AP242)</text>
          </svg>
          <figcaption>
            Figure 5.3 &mdash; Left: <code>Delaunay::ForceLegal()</code> evaluates the 3&times;3 lifted-paraboloid
            <code>InCircleTest()</code> on each loose interior diagonal and flips illegal quads until every loose edge
            is Delaunay legal while fixed contour edges stay locked. Right: <code>planar_step.cpp</code> lifts CCW
            outer wires and CW hole wires into 2.5D OCCT prisms with a 1&nbsp;&mu;m Z-overshoot on cutout tools.
          </figcaption>
        </figure>
      </div>
    </section>

    <section class="section" aria-labelledby="refs-heading">
      <div class="section-head">
        <p class="section-kicker">Foundational papers, textbooks &amp; open-source kernels</p>
        <h2 id="refs-heading">References &amp; Further Reading</h2>
      </div>
      <ol class="ref-list">
        <li>
          <span class="ref-cite"><strong>de Berg, M., Cheong, O., van Kreveld, M., &amp; Overmars, M.</strong> (2008). <em>Computational Geometry: Algorithms and Applications</em> (3rd ed.). Springer.</span>
          <p class="ref-note">
            Chapters 2, 3, and 9 provide the clearest textbook treatment of Doubly-Connected Edge Lists (DCEL),
            plane-sweep segment intersection, monotone polygon triangulation, and the lifted-paraboloid geometry of
            Delaunay triangulations.
          </p>
        </li>
        <li>
          <span class="ref-cite"><strong>Bentley, J. L., &amp; Ottmann, T. A.</strong> (1979). &ldquo;Algorithms for Reporting and Counting Geometric Intersections.&rdquo; <em>IEEE Transactions on Computers</em>, C-28(9), 643&ndash;647.</span>
          <p class="ref-note">
            The classic plane-sweep formulation for segment noding that underpins modern arrangement and clipping
            algorithms, establishing how event queues and active edge orderings bound intersection work.
          </p>
        </li>
        <li>
          <span class="ref-cite"><strong>Guibas, L., &amp; Stolfi, J.</strong> (1985). &ldquo;Primitives for the Manipulation of General Subdivisions and the Computation of Voronoi Diagrams.&rdquo; <em>ACM Transactions on Graphics</em>, 4(2), 74&ndash;123.</span>
          <p class="ref-note">
            Introduces the algebraic quad-edge and twin half-edge calculus for planar subdivisions, illuminating why
            cyclic angle ordering around vertices completely captures both face topology and its dual graph.
          </p>
        </li>
        <li>
          <span class="ref-cite"><strong>Vatti, B. R.</strong> (1992). &ldquo;A Generic Solution to Polygon Clipping.&rdquo; <em>Communications of the ACM</em>, 35(7), 56&ndash;63.</span>
          <p class="ref-note">
            Defines the horizontal scanbeam and local-minima bound architecture used across arbitrary self-intersecting
            subject and clip polygons, forming the algorithmic backbone of Clipper2&rsquo;s boolean solver.
          </p>
        </li>
        <li>
          <span class="ref-cite"><strong>Johnson, A.</strong> (2010&ndash;2025). <em>Clipper2: Polygon Clipping, Offsetting and Triangulation Library</em>. Open-source C++ implementation (Boost Software License). <a href="https://github.com/AngusJohnson/Clipper2" target="_blank" rel="noopener noreferrer">github.com/AngusJohnson/Clipper2</a></span>
          <p class="ref-note">
            Geometer&rsquo;s vendored 2D engine in <code>third_party/clipper2/</code>; its <code>clipper.offset.cpp</code>
            and <code>clipper.triangulation.cpp</code> files are worth reading directly for integer-grid exactness,
            concave-loop offsetting, and active-edge hole bridging.
          </p>
        </li>
        <li>
          <span class="ref-cite"><strong>Serra, J.</strong> (1982). <em>Image Analysis and Mathematical Morphology</em>. Academic Press.</span>
          <p class="ref-note">
            Establishes the algebraic theory of Minkowski dilation, erosion, opening, and closing operators that
            motivates Geometer&rsquo;s slit-sealing <code>cleanup_regions()</code> pass.
          </p>
        </li>
        <li>
          <span class="ref-cite"><strong>Lawson, C. L.</strong> (1977). &ldquo;Software for C<sup>1</sup> Surface Interpolation.&rdquo; In J. R. Rice (Ed.), <em>Mathematical Software III</em> (pp. 161&ndash;194). Academic Press.</span>
          <p class="ref-note">
            Proves the max-min angle optimality and finite termination of iterative diagonal swapping on triangulated
            quadrilaterals, directly implemented in Clipper2&rsquo;s <code>ForceLegal()</code> loop.
          </p>
        </li>
        <li>
          <span class="ref-cite"><strong>Chew, L. P.</strong> (1989). &ldquo;Constrained Delaunay Triangulations.&rdquo; <em>Algorithmica</em>, 4(1), 97&ndash;108.</span>
          <p class="ref-note">
            Formalizes the Constrained Delaunay visibility criterion &mdash; proving that locking fixed boundary and
            hole segments preserves the empty-circumcircle guarantee among mutually visible vertices without inserting
            Steiner points.
          </p>
        </li>
        <li>
          <span class="ref-cite"><strong>Shewchuk, J. R.</strong> (1996). &ldquo;Triangle: Engineering a 2D Quality Mesh Generator and Delaunay Triangulator.&rdquo; In <em>Applied Computational Geometry: Towards Geometric Engineering</em> (LNCS 1148, pp. 203&ndash;222). Springer.</span>
          <p class="ref-note">
            A practical engineering tour of Constrained Delaunay predicates, floating-point degeneracy pitfalls, and
            exact orientation/in-circle determinant conditioning in production triangulators.
          </p>
        </li>
        <li>
          <span class="ref-cite"><strong>Open CASCADE SAS.</strong> <em>Open CASCADE Technology (OCCT): Modeling Data, B-Rep Topology &amp; Extended Data Exchange (XCAF) Documentation</em>. <a href="https://dev.opencascade.org/" target="_blank" rel="noopener noreferrer">dev.opencascade.org</a></span>
          <p class="ref-note">
            Documents the topological orientation rules for <code>TopoDS_Face</code> outer and inner wires, prism
            sweeps in <code>BRepPrimAPI_MakePrism</code>, boolean cuts in <code>BRepAlgoAPI_Cut</code>, and AP214/AP242
            color/name attachment via <code>STEPCAFControl_Writer</code>.
          </p>
        </li>
      </ol>
    </section>

    <section class="section">
      <div class="pager">
        <a class="btn" href="curve-fitting.html">&larr; Chapter 4: Arc &amp; B&eacute;zier Fitting</a>
        <a class="btn btn-primary" href="../cli.html">Explore CLI &amp; IPC Reference &rarr;</a>
      </div>
    </section>`,
  });
}
