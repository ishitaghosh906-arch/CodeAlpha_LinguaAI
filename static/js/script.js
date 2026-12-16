// ======================================
// LinguaAI - Translation Functionality
// ======================================

const sourceLanguage = document.getElementById("sourceLanguage");
const targetLanguage = document.getElementById("targetLanguage");

const inputText = document.getElementById("inputText");
const outputText = document.getElementById("outputText");
const outputPlaceholder = document.getElementById("outputPlaceholder");

const translateButton = document.getElementById("translateButton");
const swapButton = document.getElementById("swapButton");

const clearButton = document.getElementById("clearButton");
const clearAction = document.getElementById("clearAction");

const copyButton = document.getElementById("copyButton");
const listenButton = document.getElementById("listenButton");

const charCount = document.getElementById("charCount");
const messageBox = document.getElementById("messageBox");
const outputStatus = document.getElementById("outputStatus");

const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");


// ======================================
// SPEECH LANGUAGE CODES
// ======================================

const speechLanguageCodes = {
    en: "en-US",
    bn: "bn-BD",
    hi: "hi-IN",
    es: "es-ES",
    fr: "fr-FR",
    de: "de-DE",
    it: "it-IT",
    pt: "pt-PT",
    ru: "ru-RU",
    ja: "ja-JP",
    ko: "ko-KR",
    "zh-CN": "zh-CN",
    ar: "ar-SA",
    nl: "nl-NL",
    tr: "tr-TR",
    pl: "pl-PL",
    sv: "sv-SE",
    da: "da-DK",
    fi: "fi-FI",
    el: "el-GR",
    id: "id-ID",
    uk: "uk-UA"
};


// ======================================
// EMPTY OUTPUT
// ======================================

function showEmptyOutput() {

    outputText.textContent = "";
    outputText.classList.remove("translated");

    outputPlaceholder.style.display = "block";

}


// ======================================
// SHOW TRANSLATION
// ======================================

function showTranslation(text) {

    outputText.textContent = text;
    outputText.classList.add("translated");

    outputPlaceholder.style.display = "none";

}


// ======================================
// SHOW MESSAGE
// ======================================

function showMessage(message, type = "success") {

    messageBox.textContent = message;
    messageBox.className = `message-box ${type}`;

    clearTimeout(showMessage.timer);

    showMessage.timer = setTimeout(() => {

        messageBox.textContent = "";
        messageBox.className = "message-box";

    }, 4000);

}


// ======================================
// CHARACTER COUNTER
// ======================================

inputText.addEventListener("input", () => {

    charCount.textContent = `${inputText.value.length}/500`;

});


// ======================================
// TRANSLATE TEXT
// ======================================

translateButton.addEventListener("click", async () => {

    const text = inputText.value.trim();

    if (!text) {

        showMessage("Please enter some text to translate.", "error");
        inputText.focus();
        return;

    }

    if (sourceLanguage.value === targetLanguage.value) {

        showMessage("Please select two different languages.", "error");
        return;

    }

    translateButton.disabled = true;

    translateButton.innerHTML = `
        <i class="fas fa-spinner fa-spin"></i>
        Translating...
    `;

    outputStatus.textContent = "Translating...";

    showEmptyOutput();

    try {

        const response = await fetch("/translate", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({

                text: text,
                source: sourceLanguage.value,
                target: targetLanguage.value

            })

        });

        const data = await response.json();

        if (!response.ok) {

            throw new Error(data.error || "Translation failed.");

        }

        if (!data.translated_text) {

            throw new Error("No translated text received.");

        }

        showTranslation(data.translated_text);

        outputStatus.textContent =
            `Translated using ${data.provider || "Translation API"}`;

        showMessage("Translation completed successfully!");

    }

    catch (error) {

        showEmptyOutput();

        outputStatus.textContent = "Translation failed";

        showMessage(
            error.message || "Something went wrong.",
            "error"
        );

    }

    finally {

        translateButton.disabled = false;

        translateButton.innerHTML = `
            <i class="fas fa-wand-magic-sparkles"></i>
            <span>Translate Now</span>
            <i class="fas fa-arrow-right"></i>
        `;

    }

});


// ======================================
// SWAP LANGUAGES
// ======================================

swapButton.addEventListener("click", () => {

    const oldSource = sourceLanguage.value;
    const oldTarget = targetLanguage.value;

    if (oldSource === "auto") {

        showMessage(
            "Please select a source language before swapping.",
            "error"
        );

        return;

    }

    sourceLanguage.value = oldTarget;
    targetLanguage.value = oldSource;

    const oldInput = inputText.value;

    const oldOutput = outputText.classList.contains("translated")
        ? outputText.textContent
        : "";

    if (oldOutput) {

        inputText.value = oldOutput;

        showTranslation(oldInput);

    } else {

        showEmptyOutput();

    }

    charCount.textContent = `${inputText.value.length}/500`;

    outputStatus.textContent = "Ready to translate";

    showMessage("Languages swapped successfully!");

});


// ======================================
// CLEAR TRANSLATION
// ======================================

function clearTranslation() {

    inputText.value = "";

    showEmptyOutput();

    charCount.textContent = "0/500";

    outputStatus.textContent = "Ready to translate";

    if ("speechSynthesis" in window) {

        speechSynthesis.cancel();

    }

}


// ======================================
// CLEAR BUTTONS
// ======================================

clearButton.addEventListener("click", () => {

    clearTranslation();

    showMessage("Text cleared successfully!");

});

clearAction.addEventListener("click", () => {

    clearTranslation();

    showMessage("Text cleared successfully!");

});


// ======================================
// COPY TRANSLATION
// ======================================

copyButton.addEventListener("click", async () => {

    const translatedText = outputText.textContent.trim();

    if (!translatedText ||
        !outputText.classList.contains("translated")) {

        showMessage("Nothing to copy!", "error");
        return;

    }

    try {

        await navigator.clipboard.writeText(translatedText);

        showMessage("Translation copied successfully!");

    }

    catch (error) {

        showMessage(
            "Unable to copy text. Check browser permissions.",
            "error"
        );

    }

});


// ======================================
// TEXT TO SPEECH
// ======================================

listenButton.addEventListener("click", () => {

    const text = outputText.textContent.trim();

    if (!text ||
        !outputText.classList.contains("translated")) {

        showMessage("No translated text to listen to.", "error");
        return;

    }

    if (!("speechSynthesis" in window)) {

        showMessage(
            "Speech is not supported in this browser.",
            "error"
        );

        return;

    }

    speechSynthesis.cancel();

    const speech = new SpeechSynthesisUtterance(text);

    speech.lang = speechLanguageCodes[targetLanguage.value] || "en-US";

    speech.rate = 0.9;
    speech.pitch = 1;

    speech.onstart = () => {

        showMessage("Playing translation...");

    };

    speech.onend = () => {

        showMessage("Speech playback completed.");

    };

    speech.onerror = (event) => {

        showMessage(
            "Speech error: " + event.error,
            "error"
        );

    };

    speechSynthesis.speak(speech);

});


// ======================================
// MOBILE MENU
// ======================================

if (menuToggle && navLinks) {

    menuToggle.addEventListener("click", () => {

        navLinks.classList.toggle("active");

    });

    document.querySelectorAll(".nav-links a").forEach(link => {

        link.addEventListener("click", () => {

            navLinks.classList.remove("active");

        });

    });

}


// ======================================
// STOP SPEECH WHEN PAGE CLOSES
// ======================================

window.addEventListener("beforeunload", () => {

    if ("speechSynthesis" in window) {

        speechSynthesis.cancel();

    }

});


// ======================================
// INITIALIZE
// ======================================

showEmptyOutput();

console.log("LinguaAI JavaScript loaded successfully.");