import { GoogleGenAI, Modality, GenerateContentResponse, Type, VideoGenerationReferenceImage, VideoGenerationReferenceType } from "@google/genai";

export const GEMINI_MODEL = "gemini-3-flash-preview";
export const VEO_MODEL = "veo-3.1-fast-generate-preview";
export const TTS_MODEL = "gemini-2.5-flash-preview-tts";

export interface VideoGenerationResult {
  downloadUrl: string;
  operationId: string;
}

export class GeminiService {
  private ai: GoogleGenAI;

  constructor() {
    // Priority: 1. User-selected key (API_KEY) 2. Default key (GEMINI_API_KEY)
    const key = (process.env.API_KEY || process.env.GEMINI_API_KEY) as string;
    if (!key) {
      throw new Error("API_KEY_MISSING");
    }
    this.ai = new GoogleGenAI({ apiKey: key });
  }

  async generateScript(prompt: string, type: 'spiritual' | 'psychology' | 'tech', vibe: string) {
    const systemInstruction = `You are a world-class content creator specializing in ${type} content for YouTube Shorts and Instagram Reels. 
    The visual style should be: ${vibe}.
    Create a compelling, high-impact script based on the user's input. 
    The script should be optimized for vertical video (9:16).
    Include:
    1. A catchy title.
    2. A hook for the first 3 seconds.
    3. The main content (around 30-60 seconds).
    4. A call to action.
    5. Visual prompts for AI video generation. These prompts should describe cinematic, atmospheric background scenes that complement the spoken script without being too distracting. Incorporate the ${vibe} aesthetic.`;

    const response = await this.ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            hook: { type: Type.STRING },
            content: { type: Type.STRING },
            cta: { type: Type.STRING },
            visualPrompts: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "List of visual descriptions for video generation"
            }
          },
          required: ["title", "hook", "content", "cta", "visualPrompts"]
        }
      }
    });

    return JSON.parse(response.text || "{}");
  }

  async generateVideo(prompt: string, resolution: '720p' | '1080p' = '720p', aspectRatio: '16:9' | '9:16' = '9:16'): Promise<string> {
    let operation = await this.ai.models.generateVideos({
      model: VEO_MODEL,
      prompt,
      config: {
        numberOfVideos: 1,
        resolution,
        aspectRatio
      }
    });

    // Poll for completion
    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 10000));
      operation = await this.ai.operations.getVideosOperation({ operation: operation });
    }

    const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!downloadLink) throw new Error("Video generation failed - no download link");

    return downloadLink;
  }

  async generateVoiceover(text: string, voiceName: 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr' = 'Kore'): Promise<{ url: string, base64: string }> {
    const response = await this.ai.models.generateContent({
      model: TTS_MODEL,
      contents: [{ parts: [{ text: `Speak this with deep emotion and clarity: ${text}` }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) throw new Error("Voiceover generation failed");

    // Gemini TTS returns raw PCM (16-bit, 24kHz, mono). We need to add a WAV header.
    const binaryString = atob(base64Audio);
    const len = binaryString.length;
    const buffer = new ArrayBuffer(44 + len);
    const view = new DataView(buffer);
    const sampleRate = 24000;

    // RIFF identifier
    view.setUint32(0, 0x52494646, false); // "RIFF"
    view.setUint32(4, 36 + len, true); // file length
    view.setUint32(8, 0x57415645, false); // "WAVE"

    // fmt chunk
    view.setUint32(12, 0x666d7420, false); // "fmt "
    view.setUint32(16, 16, true); // length of fmt chunk
    view.setUint16(20, 1, true); // format (1 = PCM)
    view.setUint16(22, 1, true); // channels (1 = mono)
    view.setUint32(24, sampleRate, true); // sample rate
    view.setUint32(28, sampleRate * 2, true); // byte rate
    view.setUint16(32, 2, true); // block align
    view.setUint16(34, 16, true); // bits per sample

    // data chunk
    view.setUint32(36, 0x64617461, false); // "data"
    view.setUint32(40, len, true); // length of data chunk

    // write PCM data
    for (let i = 0; i < len; i++) {
      view.setUint8(44 + i, binaryString.charCodeAt(i));
    }

    const blob = new Blob([buffer], { type: 'audio/wav' });
    
    // Convert the WAV buffer back to base64 for the server merge
    const wavBase64 = btoa(
      new Uint8Array(buffer)
        .reduce((data, byte) => data + String.fromCharCode(byte), '')
    );

    return {
      url: URL.createObjectURL(blob),
      base64: wavBase64
    };
  }
}
