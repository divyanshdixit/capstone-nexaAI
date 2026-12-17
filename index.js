import express from "express";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { SYSTEM_INSTRUCTION } from "./prompt.js";
import {buildPrompt, validateTicketResult} from "./utils/index.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 8000;
const API_KEY= process.env.GEMINI_API_KEY;
const MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash";


const ai = new GoogleGenAI({
    apiKey:API_KEY,
})

app.use(express.json());
app.use(express.static('public'));


// end point:

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", model: MODEL });
});

app.post("/api/tickets/analyze", async (req, res) => {
    try {
    const message = req.body?.message;

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        error: "Please provide a non-empty customer message."
      });
    }

    if (message.length > 5000) {
      return res.status(400).json({
        error: "Message is too long. Maximum length is 5000 characters."
      });
    }

        const response = await ai.models.generateContent({
      model: MODEL,
      contents: buildPrompt(message.trim()),
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.2, // 0 to 2
        responseMimeType: "application/json",
        maxOutputTokens: 700
      }
    });

    const responseText = response.text;

    if (!responseText) {
      return res.status(502).json({
        error: "The AI returned an empty response. Please try again."
      });
    }

     let analysis;
    try {
      analysis = JSON.parse(responseText);
    } catch {
      return res.status(502).json({
        error: "The AI response was not valid JSON. Please try again."
      });
    }

    // validation of the parsed JSON
    const validationError = validateTicketResult(analysis);
    if (validationError) {
      return res.status(502).json({
        error: "The AI response did not match the expected format.",
        details: validationError
      });
    }

     return res.json({ success: true, analysis });

     } catch (error) {
    console.error("Ticket analysis failed:", error);

    const status = Number(error?.status) || Number(error?.code);

    if (status === 429) {
      return res.status(429).json({
        error: "Gemini rate limit or quota reached. Check your quota and try again later."
      });
    }

    return res.status(500).json({
      error: "Unable to analyze this message. Check the server logs and API configuration."
    });
  }

})

app.post('/api/generate', async (req, res) => {
    const { prompt } = req.body;

    try {
        const {prompt, temperature} = req.body;
        if(!prompt || typeof prompt !== 'string') {
            return res.status(400).json({ error: 'Invalid prompt' });
        }
        if(prompt.length > 10000) {
            return res.status(400).json({ error: 'Prompt is too long' });
        }

        const selectedTemp = Number(temperature ?? 0.7);
        
        // send the prompt to the Gemini API
        const response = await ai.models.generateContent({
            model: 'gemini-3.5-flash-lite',
            content: prompt,
            config: {
                temperature: selectedTemp,
            }
        })
        res.json({
            success: true,
            answer: response.text
        })
    }catch (error) {
        res.status(500).json({ error: 'Failed to generate content' });
    }

})


app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
})


/**
 * receive the customer message,
 * send it to Gemini, 
 * parse the JSON response,
 * validate the fields,
 * return the result to the browser
 */