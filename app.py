from flask import Flask, render_template, request, jsonify

import deepl
import os
import json
import urllib.parse
import urllib.request
import urllib.error

from dotenv import load_dotenv


# ======================================
# INITIALIZATION
# ======================================

load_dotenv()

app = Flask(__name__)

DEEPL_API_KEY = os.getenv("DEEPL_API_KEY")

translator = None

if DEEPL_API_KEY:
    translator = deepl.DeepLClient(DEEPL_API_KEY)


# ======================================
# SUPPORTED LANGUAGES
# ======================================

LANGUAGES = {

    "en": "English",
    "bn": "Bengali",
    "hi": "Hindi",
    "es": "Spanish",
    "fr": "French",
    "de": "German",
    "it": "Italian",
    "pt": "Portuguese",
    "ru": "Russian",
    "ja": "Japanese",
    "ko": "Korean",
    "zh-CN": "Chinese",
    "ar": "Arabic",
    "nl": "Dutch",
    "tr": "Turkish",
    "pl": "Polish",
    "sv": "Swedish",
    "da": "Danish",
    "fi": "Finnish",
    "el": "Greek",
    "id": "Indonesian",
    "uk": "Ukrainian"

}


# ======================================
# DEEPL LANGUAGE CODES
# ======================================

# Bengali and Hindi are kept in the application.
# They are not included here because this DeepL
# configuration does not provide these language codes.

DEEPL_SOURCE_CODES = {

    "en": "EN",
    "fr": "FR",
    "es": "ES",
    "de": "DE",
    "it": "IT",
    "pt": "PT",
    "ru": "RU",
    "ja": "JA",
    "ko": "KO",
    "zh-CN": "ZH",
    "ar": "AR",
    "nl": "NL",
    "tr": "TR",
    "pl": "PL",
    "sv": "SV",
    "da": "DA",
    "fi": "FI",
    "el": "EL",
    "id": "ID",
    "uk": "UK"

}


DEEPL_TARGET_CODES = {

    "en": "EN-US",
    "fr": "FR",
    "es": "ES",
    "de": "DE",
    "it": "IT",
    "pt": "PT-PT",
    "ru": "RU",
    "ja": "JA",
    "ko": "KO",
    "zh-CN": "ZH-HANS",
    "ar": "AR",
    "nl": "NL",
    "tr": "TR",
    "pl": "PL",
    "sv": "SV",
    "da": "DA",
    "fi": "FI",
    "el": "EL",
    "id": "ID",
    "uk": "UK"

}


# ======================================
# MYMEMORY TRANSLATION
# ======================================

def mymemory_translate(text, source, target):

    chunks = []

    current_chunk = ""

    # MyMemory request size is limited.
    # Keep each chunk below 450 UTF-8 bytes.

    for word in text.split(" "):

        test_chunk = (current_chunk + " " + word).strip()

        if len(test_chunk.encode("utf-8")) > 450:

            if current_chunk:
                chunks.append(current_chunk)

            current_chunk = word

        else:

            current_chunk = test_chunk

    if current_chunk:
        chunks.append(current_chunk)

    translated_chunks = []

    for chunk in chunks:

        params = {

            "q": chunk,
            "langpair": f"{source}|{target}"

        }

        url = (
            "https://api.mymemory.translated.net/get?"
            + urllib.parse.urlencode(params)
        )

        req = urllib.request.Request(

            url,

            headers={
                "User-Agent": "LinguaAI/1.0"
            }

        )

        with urllib.request.urlopen(req, timeout=25) as response:

            result = json.loads(
                response.read().decode("utf-8")
            )

        if str(result.get("responseStatus")) != "200":

            error = result.get(
                "responseDetails",
                "Translation unavailable."
            )

            raise Exception(error)

        translated = result.get(
            "responseData", {}
        ).get("translatedText", "")

        if not translated:

            raise Exception("No translation received.")

        translated_chunks.append(translated)

    return " ".join(translated_chunks)


# ======================================
# HOME ROUTE
# ======================================

@app.route("/")
def home():

    return render_template("index.html")


# ======================================
# TRANSLATION ROUTE
# ======================================

@app.route("/translate", methods=["POST"])
def translate():

    try:

        data = request.get_json(silent=True)

        if not data:

            return jsonify({
                "error": "Invalid request."
            }), 400

        text = data.get("text", "").strip()

        source = data.get("source", "auto")

        target = data.get("target", "bn")


        # INPUT VALIDATION

        if not text:

            return jsonify({
                "error": "Please enter some text."
            }), 400

        if len(text) > 500:

            return jsonify({
                "error": "Maximum 500 characters allowed."
            }), 400

        if source != "auto" and source not in LANGUAGES:

            return jsonify({
                "error": "Invalid source language."
            }), 400

        if target not in LANGUAGES:

            return jsonify({
                "error": "Invalid target language."
            }), 400

        if source == target:

            return jsonify({
                "error": "Please select two different languages."
            }), 400


        # ======================================
        # FIRST ATTEMPT: DEEPL
        # ======================================

        if translator:

            if (
                target in DEEPL_TARGET_CODES
                and (
                    source == "auto"
                    or source in DEEPL_SOURCE_CODES
                )
            ):

                try:

                    source_code = (
                        None
                        if source == "auto"
                        else DEEPL_SOURCE_CODES[source]
                    )

                    result = translator.translate_text(

                        text,

                        source_lang=source_code,

                        target_lang=DEEPL_TARGET_CODES[target]

                    )

                    return jsonify({

                        "translated_text": result.text,

                        "detected_language": (
                            result.detected_source_lang.lower()
                        ),

                        "provider": "DeepL"

                    })

                except Exception as error:

                    print("DeepL Error:", error)


        # ======================================
        # SECOND ATTEMPT: MYMEMORY
        # ======================================

        try:

            mymemory_source = (
                "autodetect"
                if source == "auto"
                else source
            )

            translated = mymemory_translate(

                text,

                mymemory_source,

                target

            )

            return jsonify({

                "translated_text": translated,

                "detected_language": source,

                "provider": "MyMemory"

            })

        except Exception as error:

            print("MyMemory Error:", error)


        # ======================================
        # BOTH APIS FAILED
        # ======================================

        return jsonify({

            "error": (
                "Translation is currently unavailable "
                "for this language pair. Please try again later."
            )

        }), 502


    except Exception as error:

        print("Translation Error:", error)

        return jsonify({

            "error": "Something went wrong. Please try again."

        }), 500


# ======================================
# RUN APPLICATION
# ======================================

if __name__ == "__main__":

    app.run(debug=True)