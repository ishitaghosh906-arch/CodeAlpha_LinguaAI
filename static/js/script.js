
// ======================================
// LinguaAI - Translation Functionality
// ======================================

const sourceLanguage = document.getElementById("sourceLanguage");
const targetLanguage = document.getElementById("targetLanguage");

const inputText = document.getElementById("inputText");
const outputText = document.getElementById("outputText");

const translateButton = document.getElementById("translateButton");
const swapButton = document.getElementById("swapButton");

const clearButton = document.getElementById("clearButton");
const clearInputButton = document.getElementById("clearInputButton");

const copyButton = document.getElementById("copyButton");
const listenButton = document.getElementById("listenButton");

const charCount = document.getElementById("charCount");
const messageBox = document.getElementById("messageBox");
const outputStatus = document.getElementById("outputStatus");

const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");


// EMPTY OUTPUT

function showEmptyOutput() {

    outputText.innerHTML = `
        <div class="empty-output">
            <div class="translation-symbol">
                <i class="fa-regular fa-comment-dots"></i>
                <i class="fa-solid fa-language"></i>
            </div>

            <strong>Your translation will appear here</strong>

            <p>Start by entering text and selecting languages.</p>
        </div>
    `;

}


// SHOW MESSAGE

function showMessage(message, type = "success") {

    messageBox.textContent = message;
    messageBox.className = `message-box ${type}`;

    clearTimeout(showMessage.timer);

    showMessage.timer = setTimeout(() => {

        messageBox.textContent = "";
        messageBox.className = "message-box";

    }, 3500);

}


// CHARACTER COUNTER

inputText.addEventListener("input", () => {

    charCount.textContent =
        `${inputText.value.length}/500`;

});


// TRANSLATE TEXT

translateButton.addEventListener("click", async () => {

    const text = inputText.value.trim();

    if (!text) {

        showMessage(
            "Please enter some text to translate.",
            "error"
        );

        inputText.focus();
        return;
    }

    if (text.length > 500) {

        showMessage(
            "Maximum 500 characters allowed.",
            "error"
        );

        return;
    }

    if (sourceLanguage.value === targetLanguage.value) {

        showMessage(
            "Please select two different languages.",
            "error"
        );

        return;
    }

    translateButton.disabled = true;

    translateButton.innerHTML = `
        <i class="fa-solid fa-spinner fa-spin"></i>
        Translating...
    `;

    outputStatus.textContent = "Translating...";

    outputText.textContent = "";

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

            throw new Error(
                data.error || "Translation failed."
            );

        }

        if (!data.translated_text) {

            throw new Error(
                "No translated text received."
            );

        }

        // DISPLAY TRANSLATION

        outputText.textContent = data.translated_text;

        outputStatus.textContent =
            "Translation completed successfully";

        showMessage(
            "Translation completed successfully!"
        );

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
            <i class="fa-solid fa-wand-magic-sparkles"></i>
            Translate
            <i class="fa-solid fa-chevron-right"></i>
        `;

    }

});


// SWAP LANGUAGES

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
        : (
            outputText.querySelector(".empty-output")
                ? ""
                : outputText.textContent
        );

    if (oldOutput) {

        inputText.value = oldOutput;
        outputText.textContent = oldInput;
        outputText.classList.add("translated");

    } else {

        inputText.value = oldInput;
        showEmptyOutput();
        outputText.classList.remove("translated");

    }

    charCount.textContent =
        `${inputText.value.length}/500`;

    outputStatus.textContent = "Ready to translate";

    showMessage("Languages swapped successfully!");

});


// CLEAR FUNCTION

function clearTranslation() {

    inputText.value = "";

    showEmptyOutput();

    outputText.classList.remove("translated");

    charCount.textContent = "0/500";

    outputStatus.textContent = "Ready to translate";

    if ("speechSynthesis" in window) {
        speechSynthesis.cancel();
    }

}


// CLEAR BUTTON

clearButton.addEventListener("click", () => {

    clearTranslation();

    showMessage("Text cleared successfully!");

});


// CLEAR INPUT BUTTON

clearInputButton.addEventListener("click", () => {

    inputText.value = "";

    charCount.textContent = "0/500";

    inputText.focus();

    showMessage("Input text cleared!");

});


// COPY TRANSLATION

copyButton.addEventListener("click", async () => {

    if (outputText.querySelector(".empty-output")) {

        showMessage("Nothing to copy!", "error");
        return;

    }

    const translatedText = outputText.textContent.trim();

    if (!translatedText) {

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


// TEXT TO SPEECH

listenButton.addEventListener("click", () => {

    if (outputText.querySelector(".empty-output")) {

        showMessage(
            "No translated text to listen to.",
            "error"
        );

        return;

    }

    const text = outputText.textContent.trim();

    if (!text) {

        showMessage(
            "No translated text to listen to.",
            "error"
        );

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

    speech.lang = targetLanguage.value;

    speech.rate = 0.9;

    speechSynthesis.speak(speech);

});


// MOBILE MENU

menuToggle.addEventListener("click", () => {

    navLinks.classList.toggle("active");

});


// CLOSE MOBILE MENU AFTER CLICKING LINK

document.querySelectorAll(".nav-links a").forEach(link => {

    link.addEventListener("click", () => {

        navLinks.classList.remove("active");

    });

});


// STOP SPEECH WHEN PAGE CLOSES

window.addEventListener("beforeunload", () => {

    if ("speechSynthesis" in window) {

        speechSynthesis.cancel();

    }

});

