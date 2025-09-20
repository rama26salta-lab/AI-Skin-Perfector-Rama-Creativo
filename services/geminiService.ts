import { GoogleGenAI, Modality } from "@google/genai";

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
    throw new Error("API_KEY environment variable is not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

interface RetouchResult {
    base64Data: string;
    mimeType: string;
}

export const retouchImage = async (
    base64ImageData: string,
    mimeType: string,
    prompt: string,
    maskBase64Data?: string
): Promise<RetouchResult> => {
    try {
        const contentParts: any[] = [
            {
                inlineData: {
                    data: base64ImageData,
                    mimeType: mimeType,
                },
            },
        ];

        if (maskBase64Data) {
            // The mask is a data URL (e.g., "data:image/png;base64,..."), so we need to extract the base64 part.
            contentParts.push({
                inlineData: {
                    data: maskBase64Data.split(',')[1],
                    mimeType: 'image/png'
                }
            });
        }
        
        contentParts.push({ text: prompt });

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image-preview',
            contents: {
                parts: contentParts,
            },
            config: {
                responseModalities: [Modality.IMAGE, Modality.TEXT],
            },
        });

        if (response.candidates && response.candidates.length > 0) {
            for (const part of response.candidates[0].content.parts) {
                if (part.inlineData) {
                    return {
                        base64Data: part.inlineData.data,
                        mimeType: part.inlineData.mimeType
                    };
                }
            }
        }

        throw new Error("The AI did not return an edited image. Please try again.");

    } catch (error) {
        console.error("Error calling Gemini API:", error);
        throw new Error("Failed to process image with AI. Please check your network connection or API key.");
    }
};