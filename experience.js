try {
    const savedTheme = localStorage.getItem("portfolio-theme");
    if (savedTheme === "light" || savedTheme === "dark") {
        document.documentElement.dataset.theme = savedTheme;
    }
} catch (error) {
    console.warn("Could not read the saved theme preference.", error);
}

document.addEventListener("DOMContentLoaded", () => {
    const createSvgIcon = (shapes) => {
        const svgNamespace = "http://www.w3.org/2000/svg";
        const svg = document.createElementNS(svgNamespace, "svg");
        svg.setAttribute("viewBox", "0 0 24 24");
        svg.setAttribute("aria-hidden", "true");
        svg.setAttribute("focusable", "false");

        shapes.forEach(({ name, attributes }) => {
            const shape = document.createElementNS(svgNamespace, name);
            Object.entries(attributes).forEach(([attribute, value]) => {
                shape.setAttribute(attribute, value);
            });
            svg.append(shape);
        });

        return svg;
    };

    const themeToggle = document.querySelector("[data-theme-toggle]");
    const themeToggleLabel = themeToggle.querySelector(".experience-theme-label");
    const themeColor = document.querySelector('meta[name="theme-color"]');

    const initialThemeIsLight = document.documentElement.dataset.theme === "light";
    themeToggle.setAttribute("aria-checked", String(initialThemeIsLight));
    themeToggleLabel.textContent = initialThemeIsLight ? "Light" : "Dark";
    themeToggle.title = `Switch to ${initialThemeIsLight ? "dark" : "light"} mode`;

    themeToggle.addEventListener("click", () => {
        const isLight = document.documentElement.dataset.theme !== "light";
        const theme = isLight ? "light" : "dark";
        document.documentElement.dataset.theme = theme;
        themeToggle.setAttribute("aria-checked", String(isLight));
        themeToggleLabel.textContent = isLight ? "Light" : "Dark";
        themeToggle.title = `Switch to ${isLight ? "dark" : "light"} mode`;
        themeColor.content = isLight ? "#f3f1ed" : "#111111";

        try {
            localStorage.setItem("portfolio-theme", theme);
        } catch (error) {
            console.warn("Could not save the theme preference.", error);
        }
    });

    document.querySelectorAll("[data-gallery]").forEach((gallery) => {
        const track = gallery.querySelector("[data-gallery-track]");
        const slides = Array.from(track.children);
        const previousButton = gallery.querySelector("[data-gallery-prev]");
        const nextButton = gallery.querySelector("[data-gallery-next]");
        const status = gallery.querySelector("[data-gallery-status]");
        previousButton.prepend(
            createSvgIcon([{ name: "path", attributes: { d: "M19 12H5m7-7-7 7 7 7" } }])
        );
        nextButton.append(
            createSvgIcon([{ name: "path", attributes: { d: "M5 12h14m-7-7 7 7-7 7" } }])
        );
        let activeIndex = 0;
        let lastFocusedElement = null;
        const lightbox = document.createElement("dialog");
        lightbox.className = "experience-lightbox";
        lightbox.setAttribute("aria-label", "Enlarged photo");

        const lightboxClose = document.createElement("button");
        lightboxClose.className = "experience-lightbox-close";
        lightboxClose.type = "button";
        lightboxClose.setAttribute("aria-label", "Close enlarged photo");
        lightboxClose.title = "Close enlarged photo";
        const closeLabel = document.createElement("span");
        closeLabel.textContent = "Close";
        lightboxClose.append(
            createSvgIcon([{ name: "path", attributes: { d: "M6 6l12 12M18 6 6 18" } }]),
            closeLabel
        );

        const lightboxImage = document.createElement("img");
        lightbox.append(lightboxClose, lightboxImage);
        document.body.append(lightbox);

        lightboxClose.addEventListener("click", () => lightbox.close());
        lightbox.addEventListener("click", (event) => {
            if (event.target === lightbox) {
                lightbox.close();
            }
        });
        lightbox.addEventListener("close", () => {
            if (lastFocusedElement?.isConnected) {
                lastFocusedElement.focus();
            }
            lastFocusedElement = null;
        });

        slides.forEach((slide, index) => {
            const image = slide.querySelector("img");
            const openButton = document.createElement("button");
            const hint = image.alt
                ? `View larger photo: ${image.alt}`
                : `View larger photo ${index + 1} of ${slides.length}`;

            openButton.className = "experience-gallery-open";
            openButton.type = "button";
            openButton.setAttribute("aria-label", hint);
            openButton.title = hint;
            const zoomControl = document.createElement("span");
            zoomControl.className = "experience-gallery-zoom";
            zoomControl.setAttribute("aria-hidden", "true");
            const zoomLabel = document.createElement("span");
            zoomLabel.textContent = "Zoom in";
            zoomControl.append(
                createSvgIcon([
                    { name: "circle", attributes: { cx: "10.5", cy: "10.5", r: "6.5" } },
                    { name: "path", attributes: { d: "m15.5 15.5 5 5M10.5 7.5v6M7.5 10.5h6" } }
                ]),
                zoomLabel
            );
            image.before(openButton);
            openButton.append(image, zoomControl);

            openButton.addEventListener("click", () => {
                lastFocusedElement = openButton;
                lightboxImage.src = image.currentSrc || image.src;
                lightboxImage.alt = image.alt;
                lightbox.showModal();
                lightboxClose.focus();
            });
        });

        const updateGallery = () => {
            activeIndex = Math.max(0, Math.min(slides.length - 1, Math.round(track.scrollLeft / track.clientWidth)));
            status.textContent = `${activeIndex + 1} / ${slides.length}`;
            previousButton.disabled = activeIndex === 0;
            nextButton.disabled = activeIndex === slides.length - 1;
        };

        const showSlide = (index) => {
            const targetIndex = Math.max(0, Math.min(slides.length - 1, index));
            track.scrollTo({
                left: targetIndex * track.clientWidth,
                behavior: "auto"
            });
            updateGallery();
        };

        previousButton.addEventListener("click", () => showSlide(activeIndex - 1));
        nextButton.addEventListener("click", () => showSlide(activeIndex + 1));
        track.addEventListener("scroll", () => window.requestAnimationFrame(updateGallery));
        track.addEventListener("keydown", (event) => {
            if (event.key === "ArrowLeft") {
                event.preventDefault();
                showSlide(activeIndex - 1);
            } else if (event.key === "ArrowRight") {
                event.preventDefault();
                showSlide(activeIndex + 1);
            }
        });
        window.addEventListener("resize", updateGallery);
        updateGallery();
    });
});
