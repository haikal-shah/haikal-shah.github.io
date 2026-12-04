(() => {
    const root = document.documentElement;
    const widget = document.querySelector("[data-accessibility-widget]");
    const trigger = widget.querySelector("[data-accessibility-trigger]");
    const panel = widget.querySelector("#accessibility-panel");
    const closeButton = widget.querySelector("[data-accessibility-close]");
    const scaleOutput = widget.querySelector("[data-accessibility-text-scale]");
    const decreaseButton = widget.querySelector("[data-accessibility-text-decrease]");
    const increaseButton = widget.querySelector("[data-accessibility-text-increase]");
    const settingInputs = Array.from(widget.querySelectorAll("[data-accessibility-setting]"));
    const baseFontSize = getComputedStyle(root).fontSize;
    const settings = {
        textScale: 1,
        highContrast: false,
        underlineLinks: false,
        reduceMotion: false,
        highlightText: false,
        readerView: false
    };

    const booleanSettings = [
        "highContrast",
        "underlineLinks",
        "reduceMotion",
        "highlightText",
        "readerView"
    ];

    const addHoverHints = () => {
        document.querySelectorAll("img[alt], a, button, label, input").forEach((element) => {
            if (element.hasAttribute("title")) {
                return;
            }

            const hint = element.getAttribute("alt")?.trim()
                || element.getAttribute("aria-label")?.trim()
                || element.closest("label")?.textContent?.replace(/\s+/g, " ").trim()
                || element.closest("li")?.textContent?.replace(/\s+/g, " ").trim()
                || element.textContent?.replace(/\s+/g, " ").trim();
            if (hint) {
                element.setAttribute("title", hint);
            }
        });
    };

    const loadSettings = () => {
        let savedSettings;
        try {
            savedSettings = localStorage.getItem("portfolio-accessibility");
        } catch (error) {
            console.warn("Could not read the saved accessibility preferences.", error);
            return;
        }

        if (!savedSettings) {
            return;
        }

        let parsedSettings;
        try {
            parsedSettings = JSON.parse(savedSettings);
        } catch (error) {
            console.warn("Could not parse the saved accessibility preferences.", error);
            return;
        }

        if (!parsedSettings || typeof parsedSettings !== "object" || Array.isArray(parsedSettings)) {
            console.warn("The saved accessibility preferences have an invalid format.");
            return;
        }

        if (typeof parsedSettings.textScale === "number" && Number.isFinite(parsedSettings.textScale)) {
            settings.textScale = Math.round(Math.max(1, Math.min(1.5, parsedSettings.textScale)) * 10) / 10;
        }

        booleanSettings.forEach((key) => {
            if (typeof parsedSettings[key] === "boolean") {
                settings[key] = parsedSettings[key];
            }
        });
    };

    const saveSettings = () => {
        try {
            localStorage.setItem("portfolio-accessibility", JSON.stringify(settings));
        } catch (error) {
            console.warn("Could not save the accessibility preferences.", error);
        }
    };

    const clearTextHighlights = () => {
        widget.ownerDocument.querySelectorAll('[data-accessibility-highlighted="true"]').forEach((highlight) => {
            highlight.replaceWith(document.createTextNode(highlight.textContent || ""));
        });
    };

    const highlightAllText = () => {
        clearTextHighlights();
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
            acceptNode(node) {
                if (!node.nodeValue || !node.nodeValue.trim()) {
                    return NodeFilter.FILTER_REJECT;
                }

                const parent = node.parentElement;
                if (!parent || parent.closest("script, style, noscript, svg, [data-accessibility-widget]")) {
                    return NodeFilter.FILTER_REJECT;
                }

                return NodeFilter.FILTER_ACCEPT;
            }
        });
        const textNodes = [];
        while (walker.nextNode()) {
            textNodes.push(walker.currentNode);
        }

        textNodes.forEach((textNode) => {
            const highlight = document.createElement("span");
            highlight.dataset.accessibilityHighlighted = "true";
            highlight.textContent = textNode.nodeValue;
            textNode.replaceWith(highlight);
        });
    };

    const setDataFlag = (name, enabled) => {
        if (enabled) {
            root.dataset[name] = "true";
        } else {
            delete root.dataset[name];
        }
    };

    const applySettings = () => {
        if (settings.textScale > 1) {
            root.style.setProperty("--accessibility-base-font-size", baseFontSize);
            root.style.setProperty("--accessibility-text-scale", String(settings.textScale));
            root.dataset.accessibilityScale = "true";
        } else {
            root.style.removeProperty("--accessibility-base-font-size");
            root.style.removeProperty("--accessibility-text-scale");
            delete root.dataset.accessibilityScale;
        }

        setDataFlag("highContrast", settings.highContrast);
        setDataFlag("underlineLinks", settings.underlineLinks);
        setDataFlag("reduceMotion", settings.reduceMotion);
        setDataFlag("readerView", settings.readerView);
        setDataFlag("highlightText", settings.highlightText);

        scaleOutput.value = `${Math.round(settings.textScale * 100)}%`;
        scaleOutput.textContent = scaleOutput.value;
        decreaseButton.disabled = settings.textScale <= 1;
        increaseButton.disabled = settings.textScale >= 1.5;
        settingInputs.forEach((input) => {
            input.checked = settings[input.dataset.accessibilitySetting];
        });

        if (settings.highlightText) {
            highlightAllText();
        } else {
            clearTextHighlights();
        }
    };

    const setPanelOpen = (isOpen, returnFocus) => {
        panel.hidden = !isOpen;
        trigger.setAttribute("aria-expanded", String(isOpen));
        trigger.setAttribute("aria-label", isOpen ? "Close accessibility settings" : "Open accessibility settings");
        if (isOpen) {
            closeButton.focus();
        } else if (returnFocus) {
            trigger.focus();
        }
    };

    addHoverHints();
    loadSettings();
    applySettings();

    trigger.addEventListener("click", () => {
        setPanelOpen(panel.hidden, false);
    });

    closeButton.addEventListener("click", () => {
        setPanelOpen(false, true);
    });

    decreaseButton.addEventListener("click", () => {
        settings.textScale = Math.max(1, Math.round((settings.textScale - 0.1) * 10) / 10);
        applySettings();
        saveSettings();
    });

    increaseButton.addEventListener("click", () => {
        settings.textScale = Math.min(1.5, Math.round((settings.textScale + 0.1) * 10) / 10);
        applySettings();
        saveSettings();
    });

    settingInputs.forEach((input) => {
        input.addEventListener("change", () => {
            settings[input.dataset.accessibilitySetting] = input.checked;
            applySettings();
            saveSettings();
        });
    });

    widget.querySelector("[data-accessibility-reset]").addEventListener("click", () => {
        settings.textScale = 1;
        booleanSettings.forEach((key) => {
            settings[key] = false;
        });
        applySettings();
        saveSettings();
    });

    document.addEventListener("pointerdown", (event) => {
        if (!panel.hidden && !widget.contains(event.target)) {
            setPanelOpen(false, false);
        }
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && !panel.hidden) {
            setPanelOpen(false, true);
        }
    });
})();
