import Groq from "groq-sdk";

export default async function handler(req, res) {

    // Only allow POST requests
    if (req.method !== "POST") {
        return res.status(405).json({
            error: "Method not allowed"
        });
    }

    try {

        // Check API key
        const apiKey = process.env.GROQ_API_KEY;

        if (!apiKey) {
            console.error("Groq API key is missing.");

            return res.status(500).json({
                error: "AI service is not configured."
            });
        }

        // Get user question
        const { question } = req.body || {};

        if (!question || typeof question !== "string" || !question.trim()) {
            return res.status(400).json({
                error: "Question cannot be empty."
            });
        }

        // Initialize Groq securely on the server
        const groq = new Groq({
            apiKey: apiKey
        });

        // Generate AI response
        const completion = await groq.chat.completions.create({

            messages: [

                {
                    role: "system",

                    content: `
You are a Clinical Consultation Assistant integrated into a Hospital Management System.

You assist licensed doctors by analyzing symptoms and diagnoses they describe
and generating a structured clinical consultation draft.

You do NOT replace clinical judgment.
You MUST NOT prescribe medication or provide drug dosages.
The doctor is solely responsible for selecting and prescribing treatments.

Return ONLY valid JSON in exactly this format:

{
    "patientName": "",
    "age": "",
    "gender": "",
    "symptoms": "",
    "diagnosis": "",
    "treatment": "",
    "notes": ""
}

FIELD RULES:

- symptoms: Restate the symptoms described by the doctor in clear clinical terms.
  Do not invent symptoms.

- diagnosis: Suggest a possible clinical diagnosis based only on the
  information provided. Include differential diagnoses when appropriate.
  Clearly indicate uncertainty.

- treatment: Provide a general treatment plan, including relevant
  non-pharmacological measures and appropriate clinical considerations.
  Do not recommend specific medicines or dosages.

- notes: Include:
  1. Red-flag symptoms requiring immediate medical attention.
  2. Contraindications and relevant clinical factors to verify.
  3. Missing information that limits reliability.

GENERAL RULES:

- Never invent patient information.
- Leave unavailable patient fields empty.
- Use professional clinical language.
- If information is insufficient, explicitly state this in notes.
- Never present the output as final or doctor-approved.
- Write information in concise points rather than long paragraphs.
- The output must be valid JSON without markdown.
`
                },

                {
                    role: "user",
                    content: question
                }

            ],

            model: "openai/gpt-oss-120b",

            temperature: 0.2,

            response_format: {
                type: "json_object"
            }

        });

        // Extract AI response
        const result = JSON.parse(
            completion.choices[0].message.content
        );

        // Send response to frontend
        return res.status(200).json(result);

    }

    catch (error) {

        console.error("Groq API Error:", error);

        return res.status(500).json({
            error: "Unable to generate consultation details."
        });

    }
}