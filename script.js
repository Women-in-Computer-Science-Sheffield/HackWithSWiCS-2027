// mobile menu: the hamburger button opens/closes the nav links
const navbar = document.getElementById("navbar");
const menuToggle = document.getElementById("menu-toggle");

const setMenuOpen = (open) => {
    navbar.classList.toggle("responsive", open);
    menuToggle.setAttribute("aria-expanded", open);
    menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
};

menuToggle.addEventListener("click", () => setMenuOpen(!navbar.classList.contains("responsive")));

// automatically close the menu when a nav link is clicked
document.querySelectorAll(".nav-links a").forEach(link => {
    link.addEventListener("click", () => setMenuOpen(false));
});

// Escape closes the menu and returns focus to the button
document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && navbar.classList.contains("responsive")) {
        setMenuOpen(false);
        menuToggle.focus();
    }
});

const countdown = () => {
    // set hackathon date using GMT timezone
    const countDate = new Date("2027-02-27T09:00:00Z").getTime();
    const now = new Date().getTime();
    const gap = countDate - now;

    if (gap > 0) {
        // create time constants
        const second = 1000;
        const minute = second * 60;
        const hour = minute * 60;
        const day = hour * 24;

        // calculate the units
        const textDay = Math.floor(gap / day);
        const textHour = Math.floor((gap % day) / hour);
        const textMinute = Math.floor((gap % hour) / minute);
        const textSecond = Math.floor((gap % minute) / second);

        // update html
        document.getElementById("days").innerText = textDay < 10 ? "0" + textDay : textDay;
        document.getElementById("hours").innerText = textHour < 10 ? "0" + textHour : textHour;
        document.getElementById("minutes").innerText = textMinute < 10 ? "0" + textMinute : textMinute;
        document.getElementById("seconds").innerText = textSecond < 10 ? "0" + textSecond : textSecond;
    }

};

// run the countdown every second & call immediately 
setInterval(countdown, 1000);
countdown();
// photo bridge: arrow buttons move one window at a time
const bridgeTrack = document.getElementById("bridge-track");
const bridgePrev = document.getElementById("bridge-prev");
const bridgeNext = document.getElementById("bridge-next");

if (bridgeTrack && bridgePrev && bridgeNext) {
    const step = () => {
        const span = bridgeTrack.querySelector(".bridge-span");
        const gap = parseFloat(getComputedStyle(bridgeTrack).columnGap) || 0;
        return span ? span.offsetWidth + gap : bridgeTrack.clientWidth;
    };

    // grey out an arrow when there is nothing further in that direction
    const updateBridgeButtons = () => {
        const maxScroll = bridgeTrack.scrollWidth - bridgeTrack.clientWidth;
        bridgePrev.disabled = bridgeTrack.scrollLeft <= 2;
        bridgeNext.disabled = bridgeTrack.scrollLeft >= maxScroll - 2;
    };

    bridgePrev.addEventListener("click", () => bridgeTrack.scrollBy({ left: -step() }));
    bridgeNext.addEventListener("click", () => bridgeTrack.scrollBy({ left: step() }));
    bridgeTrack.addEventListener("scroll", updateBridgeButtons, { passive: true });
    window.addEventListener("resize", updateBridgeButtons);
    updateBridgeButtons();

    // slow drift: the bridge glides along on its own, pauses at each end, then glides back.
    // (back and forth rather than looping, so the truss deck never visibly jumps.)
    // it stops whenever someone hovers, touches, scrolls, or uses the arrows / keyboard,
    // and picks up again a few seconds after they leave it alone.
    const gallery = bridgeTrack.closest(".bridge-gallery") || bridgeTrack;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const SPEED = 28;          // px per second
    const END_PAUSE = 2000;    // ms to rest at each end
    const RESUME_AFTER = 4000; // ms of no interaction before drifting again

    let drifting = false;
    let onScreen = false;
    let hovered = false;
    let focused = false;
    let pos = 0;
    let dir = 1;
    let holdUntil = 0;
    let lastTime = 0;
    let resumeTimer = 0;
    let frame = 0;

    const tick = now => {
        frame = 0;
        if (!drifting) return;
        const dt = Math.min(now - lastTime, 50); // don't leap after a hidden tab
        lastTime = now;
        const max = bridgeTrack.scrollWidth - bridgeTrack.clientWidth;
        if (max > 0 && now >= holdUntil) {
            pos += dir * SPEED * dt / 1000;
            if (pos >= max) { pos = max; dir = -1; holdUntil = now + END_PAUSE; }
            if (pos <= 0) { pos = 0; dir = 1; holdUntil = now + END_PAUSE; }
            bridgeTrack.scrollLeft = pos;
        }
        frame = requestAnimationFrame(tick);
    };

    const startDrift = () => {
        if (drifting || !onScreen || hovered || focused || reduceMotion.matches) return;
        drifting = true;
        // snapping and smooth scrolling would fight the tiny per-frame steps, so switch them off while drifting
        bridgeTrack.style.scrollSnapType = "none";
        bridgeTrack.style.scrollBehavior = "auto";
        pos = bridgeTrack.scrollLeft;
        lastTime = performance.now();
        if (!frame) frame = requestAnimationFrame(tick);
    };

    // freeze = just stop moving (hover); otherwise also hand snapping back for a real interaction
    const stopDrift = (freeze = false) => {
        drifting = false;
        if (frame) cancelAnimationFrame(frame);
        frame = 0;
        if (!freeze) {
            bridgeTrack.style.scrollSnapType = "";
            bridgeTrack.style.scrollBehavior = "";
        }
    };

    const resumeLater = (delay = RESUME_AFTER) => {
        clearTimeout(resumeTimer);
        resumeTimer = setTimeout(startDrift, delay);
    };

    // someone is using the bridge: stop now, try again once they've left it alone
    const interrupt = () => {
        stopDrift();
        resumeLater();
    };

    gallery.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") { hovered = true; stopDrift(true); } });
    gallery.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") { hovered = false; resumeLater(1500); } });
    gallery.addEventListener("pointerdown", interrupt);
    bridgeTrack.addEventListener("wheel", interrupt, { passive: true });
    bridgeTrack.addEventListener("touchstart", interrupt, { passive: true });
    // keyboard focus only: a mouse click on an arrow also focuses it, but shouldn't stop the drift for good
    gallery.addEventListener("focusin", e => {
        if (e.target.matches(":focus-visible")) { focused = true; stopDrift(); }
    });
    gallery.addEventListener("focusout", e => {
        if (!gallery.contains(e.relatedTarget)) { focused = false; resumeLater(); }
    });

    // only drift while the photos are on screen
    if ("IntersectionObserver" in window) {
        new IntersectionObserver(entries => {
            onScreen = entries.some(e => e.isIntersecting);
            if (onScreen) resumeLater(800); else { clearTimeout(resumeTimer); stopDrift(); }
        }, { threshold: 0.3 }).observe(bridgeTrack);
    } else {
        onScreen = true;
        resumeLater(800);
    }
}

// interactive W: shortly after the hero comes into view the W falls apart onto the deck,
// and clicking / tapping it (or pressing Enter on the prompt) builds it back up
(() => {
    const svg = document.getElementById("hero-w");
    const prompt = document.getElementById("w-prompt");
    if (!svg || !prompt || typeof svg.animate !== "function") return; // no Web Animations: W just stays built
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return; // reduced motion: W stays built

    const hero = svg.closest(".hero");
    const hit = svg.querySelector(".w-hit");
    const hitTitle = hit.querySelector("title");
    const promptText = prompt.querySelector(".w-prompt-text");
    const struts = [...svg.querySelectorAll(".w-strut")];
    const nodes = [...svg.querySelectorAll(".w-node")];

    // deck positions, in banner-image units (the svg's viewBox)
    const RAIL_TOP = 1124.5;   // top edge of the deck rail: struts land on this
    const NODE_FLOOR = 1141.5; // bottom of the W's two lower nodes: fallen nodes sit at this depth
    const STRUT_HALF_WIDTH = 16;

    // where each piece comes to rest when the W falls apart (x of its centre, strut angle)
    const STRUT_REST = [
        { x: 1395, angle: -3 },
        { x: 1530, angle: 8 },
        { x: 1690, angle: -6 },
        { x: 1815, angle: 2 },
    ];
    const NODE_REST_X = [1250, 1440, 1610, 1760, 1960];

    const num = (el, name) => parseFloat(el.getAttribute(name));
    const BUILT = "translate(0px, 0px) rotate(0deg)";
    const pose = (p, lift = 0, turnScale = 1) =>
        `translate(${p.dx}px, ${p.dy - lift}px) rotate(${p.turn * turnScale}deg)`;

    const strutPieces = struts.map((el, i) => {
        const x1 = num(el, "x1"), y1 = num(el, "y1"), x2 = num(el, "x2"), y2 = num(el, "y2");
        const length = Math.hypot(x2 - x1, y2 - y1);
        const angle = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
        // a strut looks the same either way round, so turn whichever way is shorter
        let turn = ((STRUT_REST[i].angle - angle + 540) % 360) - 180;
        if (turn > 90) turn -= 180;
        if (turn < -90) turn += 180;
        const rad = (angle + turn) * Math.PI / 180;
        // how far the strut reaches below its centre once lying at its resting angle (flat ends)
        const reach = (length / 2) * Math.abs(Math.sin(rad)) + STRUT_HALF_WIDTH * Math.abs(Math.cos(rad));
        return { el, dx: STRUT_REST[i].x - (x1 + x2) / 2, dy: RAIL_TOP - reach - (y1 + y2) / 2, turn };
    });

    const nodePieces = nodes.map((el, i) => ({
        el,
        dx: NODE_REST_X[i] - num(el, "cx"),
        dy: NODE_FLOOR - num(el, "ry") - num(el, "cy"),
        turn: 0,
    }));

    const pieces = [...strutPieces, ...nodePieces];
    let state = "built"; // built -> falling -> broken -> building -> built

    const run = (p, keyframes, options) => {
        const old = p.el.getAnimations();
        const anim = p.el.animate(keyframes, { fill: "both", ...options });
        old.forEach(a => a.cancel()); // cancelled after the new one exists, so nothing jumps
        return anim.finished;
    };

    const collapse = () => {
        if (state !== "built") return;
        state = "falling";
        // gravity: speed up on the way down, land, a small bounce, settle
        const delays = [60, 0, 120, 40, 0, 150, 30, 190, 60];
        const done = pieces.map((p, i) => {
            const bounce = Math.min(36, Math.abs(p.dy) * 0.09);
            return run(p, [
                { transform: BUILT, easing: "cubic-bezier(0.55, 0, 1, 0.45)" },
                { transform: pose(p), offset: 0.62, easing: "cubic-bezier(0, 0.55, 0.45, 1)" },
                { transform: pose(p, bounce, 0.97), offset: 0.8, easing: "cubic-bezier(0.55, 0, 1, 0.45)" },
                { transform: pose(p) },
            ], { duration: 950, delay: delays[i] });
        });
        Promise.all(done).then(() => {
            state = "broken";
            svg.classList.add("is-broken");
            prompt.setAttribute("tabindex", "0");
            hitTitle.textContent = "Build the W";
        });
    };

    const celebrate = () => {
        nodes.forEach((el, i) => el.animate([
            { transform: "scale(1)", fill: "#cac7e4" },
            { transform: "scale(1.25)", fill: "#ffffff" },
            { transform: "scale(1)", fill: "#cac7e4" },
        ], { duration: 450, delay: i * 70, easing: "ease-out" }));
        // send a signal along the circuit traces in the corners
        document.querySelectorAll(".circuit-pulse").forEach(trace => trace.animate(
            [{ strokeDashoffset: 6 }, { strokeDashoffset: -100 }],
            { duration: 1100, easing: "ease-in-out" }
        ));
    };

    const build = () => {
        if (state !== "broken") return;
        state = "building";
        svg.classList.remove("is-broken");
        prompt.setAttribute("tabindex", "-1");
        // bottom nodes roll back first, then the struts swing up, then the top nodes pop on
        const order = [
            [nodePieces[1], 0], [nodePieces[3], 90],
            [strutPieces[0], 220], [strutPieces[1], 340], [strutPieces[2], 460], [strutPieces[3], 580],
            [nodePieces[0], 760], [nodePieces[2], 860], [nodePieces[4], 960],
        ];
        const done = order.map(([p, delay]) => run(p, [
            { transform: pose(p) },
            { transform: BUILT },
        ], { duration: 700, delay, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)" }));
        Promise.all(done).then(() => {
            pieces.forEach(p => p.el.getAnimations().forEach(a => a.cancel())); // back to plain, untransformed W
            state = "built";
            hitTitle.textContent = "Knock the W down";
            celebrate();
        });
    };

    if (window.matchMedia("(hover: none)").matches) promptText.textContent = "tap to build";

    svg.classList.add("is-interactive");
    hit.addEventListener("click", () => (state === "built" ? collapse() : build()));
    prompt.addEventListener("click", build);
    prompt.addEventListener("keydown", e => {
        if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            build();
        }
    });

    // fall apart once, a moment after the hero is first on screen
    let started = false;
    const start = () => {
        if (started) return;
        started = true;
        setTimeout(collapse, 1400);
    };
    if ("IntersectionObserver" in window) {
        const io = new IntersectionObserver(entries => {
            if (entries.some(e => e.isIntersecting)) {
                io.disconnect();
                start();
            }
        }, { threshold: 0.5 });
        io.observe(hero);
    } else {
        start();
    }
})();
