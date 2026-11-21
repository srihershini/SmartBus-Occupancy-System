
import { GoogleGenAI, Type, Modality } from "@google/genai";
import { PassengerLog } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const MIN_GAP = 1000; 
let lastRequestTime = 0;
let isSystemCoolingDown = false;
let requestQueue: Promise<any> = Promise.resolve();

const safeExecute = async <T>(task: () => Promise<T>): Promise<T | null> => {
  if (isSystemCoolingDown) return null;

  const result = requestQueue.then(async () => {
    const now = Date.now();
    const waitTime = Math.max(0, MIN_GAP - (now - lastRequestTime));
    
    if (waitTime > 0) await new Promise(resolve => setTimeout(resolve, waitTime));

    try {
      lastRequestTime = Date.now();
      return await task();
    } catch (error: any) {
      const errorMsg = error.message || JSON.stringify(error);
      if (errorMsg.includes('429') || errorMsg.includes('quota') || errorMsg.includes('RESOURCE_EXHAUSTED')) {
        isSystemCoolingDown = true;
        setTimeout(() => { isSystemCoolingDown = false; }, 60000);
      }
      throw error;
    }
  });

  requestQueue = result.catch(() => {}); 
  return result;
};

export const getSystemStatus = () => ({
  isCooling: isSystemCoolingDown,
  nextAvailableIn: Math.max(0, MIN_GAP - (Date.now() - lastRequestTime))
});

export interface DetectionResult {
  action: 'ENTRY' | 'EXIT' | 'NONE';
  confidence: number;
  vector: 'INBOUND' | 'OUTBOUND' | 'NONE';
  peopleCount: number;
}

function decode(base64: string) {
  if (!base64 || typeof base64 !== 'string') return new Uint8Array(0);
  try {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
  } catch (e) {
    console.error("Base64 decoding failed:", e);
    return new Uint8Array(0);
  }
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

export const speakStatus = (text: string, forceHighQuality = false) => {
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.rate = 0.75;
  utter.pitch = 1.0;
  utter.volume = 1.0;
  window.speechSynthesis.speak(utter);

  if (forceHighQuality) {
    (async () => {
      try {
        const response = await ai.models.generateContent({
          model: "gemini-2.5-flash-preview-tts",
          contents: [{ parts: [{ text }] }],
          config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: 'Kore' },
              },
            },
          },
        });

        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (base64Audio) {
          const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
          const audioBuffer = await decodeAudioData(decode(base64Audio), audioCtx, 24000, 1);
          const source = audioCtx.createBufferSource();
          source.buffer = audioBuffer;
          source.connect(audioCtx.destination);
          source.start();
        }
      } catch (e) {
        console.error("Gemini TTS fallback failed", e);
      }
    })();
  }
};

export const analyzePassengerFlow = async (
  logs: PassengerLog[],
  totalSeats: number,
  currentOccupancy: number
): Promise<string> => {
  const result = await safeExecute(async () => {
    const recentLogs = logs.slice(-3).map(log => ({
      action: log.action,
      time: log.timestamp.toLocaleTimeString()
    }));

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Status: ${currentOccupancy}/${totalSeats} seats taken. Recent: ${JSON.stringify(recentLogs)}. 5-word advice for the bus driver.`,
    });

    return response.text || "Monitoring...";
  });

  return result || "AI busy...";
};

export const detectPassengerMovementSequence = async (base64Frames: string[]): Promise<DetectionResult> => {
  const result = await safeExecute(async () => {
    const imageParts = base64Frames.map((data) => ({
      inlineData: { mimeType: 'image/jpeg', data }
    }));

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          ...imageParts,
          { text: `You are an AI vision system for a bus occupancy tracker.
          Analyze these sequential frames to detect passenger movement:
          
          1. DIRECTIONAL LOGIC:
             - Movement from RIGHT side of the frame towards the LEFT side: Classify as 'ENTRY'. This increases the passenger count.
             - Movement from LEFT side of the frame towards the RIGHT side: Classify as 'EXIT'. This decreases the passenger count.
          
          2. COUNTING:
             - Count the total number of people performing the action.
             - Even partially visible people should be counted.
          
          3. SENSITIVITY:
             - Be highly sensitive to people crossing the threshold area.
             - If no clear boarding/deboarding movement is visible, return 'NONE'.
          
          Provide the output in valid JSON matching the schema.` }
        ]
      },
      config: { 
        temperature: 0,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            peopleCount: { type: Type.INTEGER, description: "Number of people detected moving." },
            action: { type: Type.STRING, enum: ['ENTRY', 'EXIT', 'NONE'], description: "Action type: ENTRY (Right to Left) or EXIT (Left to Right)." },
            confidence: { type: Type.NUMBER, description: "Confidence score (0.0 to 1.0)." },
            vector: { type: Type.STRING, enum: ['INBOUND', 'OUTBOUND', 'NONE'] }
          },
          required: ['peopleCount', 'action', 'confidence', 'vector']
        }
      }
    });

    try {
      const text = response.text || '{}';
      const parsed = JSON.parse(text);
      if (parsed.action === 'ENTRY') parsed.vector = 'INBOUND';
      if (parsed.action === 'EXIT') parsed.vector = 'OUTBOUND';
      return parsed as DetectionResult;
    } catch (e) {
      return { action: 'NONE', confidence: 0, vector: 'NONE', peopleCount: 0 } as DetectionResult;
    }
  });

  return result || ({ action: 'NONE', confidence: 0, vector: 'NONE', peopleCount: 0 } as DetectionResult);
};
