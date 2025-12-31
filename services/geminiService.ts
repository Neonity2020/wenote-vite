import { GoogleGenAI } from "@google/genai";

const getApiKey = () => {
  return localStorage.getItem('wenote_api_key') || process.env.API_KEY || '';
};

export const polishText = async (text: string, instruction: string): Promise<string> => {
  const apiKey = getApiKey();
  if (!apiKey) throw new Error("API Key missing");
  const ai = new GoogleGenAI({ apiKey });
  
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: text,
      config: {
        systemInstruction: instruction,
      }
    });
    return response.text || text;
  } catch (error) {
    console.error("Gemini Error:", error);
    throw error;
  }
};

export const generateTitle = async (content: string): Promise<string> => {
  const apiKey = getApiKey();
  if (!apiKey) throw new Error("API Key missing");
  const ai = new GoogleGenAI({ apiKey });

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Generate a catchy, click-worthy title (under 20 characters) for a WeChat article based on this content snippet. 
      Return ONLY the title.
      
      Content:
      ${content.substring(0, 500)}`,
    });
    return response.text?.replace(/["«»]/g, '').trim() || "Untitled Note";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Untitled Note";
  }
};