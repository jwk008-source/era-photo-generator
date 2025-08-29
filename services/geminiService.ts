import { GoogleGenAI, Modality } from "@google/genai";
import type { Decade } from '../types';

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable is not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const getPromptForDecade = (decade: Decade): string => {
    switch (decade) {
        case '40s':
            return "Reimagine the person in this photo with the fashion, hairstyle, and overall aesthetic of the 1940s. The final image should look like an authentic, slightly faded, black and white or sepia-toned photograph from that era.";
        case '50s':
            return "Transform this photo to capture the essence of the 1950s. Think rockabilly style, classic diners, and the vibrant, optimistic post-war look. The photo should have a classic, slightly saturated film quality.";
        case '60s':
            return "Convert this image to reflect the 1960s. Embrace the mod fashion, psychedelic patterns, or the classic hippie look. The photo aesthetic should have the feel of vintage film photography from the sixties.";
        case '70s':
            return "Reimagine this photo with a 1970s aesthetic. Incorporate disco fashion, bell bottoms, and earthy tones. The image should have a warm, grainy film look, characteristic of photos from that decade.";
        case '80s':
            return "Transform this person into an 80s icon. Think big hair, neon colors, and bold makeup. The photo should have a slightly faded, flash-photography look, reminiscent of a polaroid or a disposable camera picture from the 1980s.";
        case '90s':
            return "Give this image a 1990s makeover. Capture the grunge, pop, or preppy styles of the era. The photo quality should resemble a typical 90s point-and-shoot camera, maybe with a date stamp in the corner.";
        case '2000s':
            return "Recreate this photo with a Y2K (Year 2000) aesthetic. Think low-rise jeans, futuristic elements, and glossy finishes. The image should look like it was taken with an early digital camera, slightly pixelated with vibrant colors.";
        case '2030s':
            return "Project this person into the 2030s. Envision a futuristic look with subtle high-tech fashion, minimalist design, and maybe augmented reality elements. The image should be hyper-realistic, crisp, and clean, as if taken with an advanced camera of the future.";
        default:
            return "Reimagine this person in the style of the selected era.";
    }
};

export const transformImage = async (
    base64Data: string,
    mimeType: string,
    decade: Decade
): Promise<string> => {
    try {
        const prompt = getPromptForDecade(decade);
        const imagePart = {
            inlineData: {
                data: base64Data,
                mimeType: mimeType,
            },
        };
        const textPart = { text: prompt };

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image-preview',
            contents: {
                parts: [imagePart, textPart],
            },
            config: {
                responseModalities: [Modality.IMAGE, Modality.TEXT],
            },
        });
        
        if (response.candidates && response.candidates.length > 0) {
            for (const part of response.candidates[0].content.parts) {
                if (part.inlineData) {
                    const base64ImageBytes = part.inlineData.data;
                    const responseMimeType = part.inlineData.mimeType;
                    return `data:${responseMimeType};base64,${base64ImageBytes}`;
                }
            }
        }
        
        throw new Error("The AI did not return an image. Please try a different photo or decade.");

    } catch (error) {
        console.error("Error transforming image:", error);
        throw new Error("Failed to communicate with the AI service. Please check your API key and try again.");
    }
};
