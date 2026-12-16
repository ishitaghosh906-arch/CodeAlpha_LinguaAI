from flask import Flask, render_template, request, jsonify
import deepl
import os
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)

DEEPL_API_KEY = os.getenv("DEEPL_API_KEY")

translator = None

if DEEPL_API_KEY:
    translator = deepl.DeepLClient(DEEPL_API_KEY)


LANGUAGES = {
    "en": "English",
    "bn": "Bengali",
    "fr": "French",
    "es": "Spanish",
    "de": "German",
    "it": "Italian",
    "pt": "Portuguese",
    "ja": "Japanese",
    "zh-CN": "Chinese",
    "ko": "Korean",
    "ar": "Arabic",
    "ru": "Russian",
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


DEEPL_CODES = {
    "en": "EN-US",
    "bn": "BN",
    "fr": "FR",
    "es": "ES",
    "de": "DE",
    "it": "IT",
    "pt": "PT-PT",
    "ja": "JA",
    "zh-CN": "ZH-HANS",
    "ko": "KO",
    "ar": "AR",
    "ru": "RU",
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


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/translate", methods=["POST"])
def translate():

    try:
        data = request.get_json()

        if not data:
            return jsonify({"error": "Invalid request."}), 400

        text = data.get("text", "").strip()
        source = data.get("source", "auto")
        target = data.get("target", "bn")

        if not text:
            return jsonify({"error": "Please enter some text."}), 400

        if len(text) > 500:
            return jsonify({
                "error": "Maximum 500 characters allowed."
            }), 400

        if target not in DEEPL_CODES:
            return jsonify({
                "error": "Target language is not supported."
            }), 400

        if source != "auto" and source not in DEEPL_CODES:
            return jsonify({
                "error": "Source language is not supported."
            }), 400

        if source == "bn":
            return jsonify({
                "error": "DeepL API does not currently support Bengali as a source language."
            }), 400

        if not translator:
            return jsonify({
                "error": "DeepL API key is missing. Check your .env file."
            }), 500

        source_code = None if source == "auto" else DEEPL_CODES[source]

        result = translator.translate_text(
            text,
            source_lang=source_code,
            target_lang=DEEPL_CODES[target]
        )
        print("DeepL API Response:", result.text)
        print("Detected Language:", result.detected_source_lang)
        translated = result.text

        return jsonify({
            "translated_text": translated,
            "detected_language": result.detected_source_lang.lower()
        })

    except deepl.DeepLException as e:
        print("DeepL API Error:", e)

        return jsonify({
            "error": "DeepL translation failed. Check your API key and supported languages."
        }), 502

    except Exception as e:
        print("Translation Error:", e)

        return jsonify({
            "error": "Something went wrong. Please try again."
        }), 500


if __name__ == "__main__":
    app.run(debug=True)