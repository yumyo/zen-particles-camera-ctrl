import { GoogleGenAI, LiveServerMessage, Modality, FunctionDeclaration, Type } from '@google/genai';

// Define the tool for the model to call
const updateTensionDeclaration: FunctionDeclaration = {
  name: 'updateHandTension',
  parameters: {
    type: Type.OBJECT,
    description: 'Update the estimated tension/expansion level based on hand gestures.',
    properties: {
      tension: {
        type: Type.NUMBER,
        description: 'A value between 0.0 (hands closed/relaxed) and 1.0 (hands wide open/stretched).',
      },
    },
    required: ['tension'],
  },
};

export class GeminiLiveService {
  private ai: GoogleGenAI;
  private sessionPromise: Promise<any> | null = null;
  private onTensionUpdate: (tension: number) => void;
  private onStatusChange: (connected: boolean, error?: string) => void;
  private streamCleanup: (() => void) | null = null;

  constructor(
    apiKey: string,
    onTensionUpdate: (t: number) => void,
    onStatusChange: (c: boolean, e?: string) => void
  ) {
    this.ai = new GoogleGenAI({ apiKey });
    this.onTensionUpdate = onTensionUpdate;
    this.onStatusChange = onStatusChange;
  }

  async connect() {
    try {
      this.onStatusChange(false);
      
      this.sessionPromise = this.ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        callbacks: {
          onopen: () => {
            console.log('Gemini Live Session Opened');
            this.onStatusChange(true);
          },
          onmessage: async (message: LiveServerMessage) => {
            // Handle tool calls (the primary way we get data back)
            if (message.toolCall) {
              for (const fc of message.toolCall.functionCalls) {
                if (fc.name === 'updateHandTension') {
                  const args = fc.args as any;
                  if (typeof args.tension === 'number') {
                    this.onTensionUpdate(args.tension);
                  }
                  
                  // Acknowledge the tool call
                  const session = await this.sessionPromise;
                  session.sendToolResponse({
                    functionResponses: {
                      id: fc.id,
                      name: fc.name,
                      response: { result: "ok" },
                    }
                  });
                }
              }
            }
          },
          onclose: () => {
            console.log('Gemini Live Session Closed');
            this.onStatusChange(false);
          },
          onerror: (e) => {
            console.error('Gemini Live Session Error', e);
            this.onStatusChange(false, 'Connection error');
          }
        },
        config: {
          // We only need simple audio modality response to keep connection alive/compliant, 
          // but we are primarily using tool calls for data.
          responseModalities: [Modality.AUDIO],
          tools: [{ functionDeclarations: [updateTensionDeclaration] }],
          systemInstruction: `
            You are a real-time vision processor for a particle system.
            Your task is to analyze the video stream and detect the user's hands.
            
            Determine a "tension" value (0.0 to 1.0):
            - 0.0: Hands are touching, closed, or relaxed near the chest.
            - 1.0: Hands are spread wide apart or gesturing with high energy/expansion.
            
            Continuously call the 'updateHandTension' function with the estimated value.
            Be responsive. If no hands are visible, default to 0.1.
          `,
        }
      });
      
      await this.sessionPromise;
    } catch (error: any) {
      console.error("Failed to connect:", error);
      this.onStatusChange(false, error.message);
    }
  }

  async startVideoStreaming(videoElement: HTMLVideoElement) {
    if (!this.sessionPromise) return;

    // Canvas to capture frames
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const sendFrame = async () => {
      if (videoElement.paused || videoElement.ended) return;

      canvas.width = videoElement.videoWidth * 0.2; // Downscale for performance
      canvas.height = videoElement.videoHeight * 0.2;
      
      ctx.drawImage(videoElement, 0, 0, canvas.width, canvas.height);
      
      const base64Data = canvas.toDataURL('image/jpeg', 0.6).split(',')[1];
      
      const session = await this.sessionPromise;
      if (session) {
        session.sendRealtimeInput({
          media: { data: base64Data, mimeType: 'image/jpeg' }
        });
      }
    };

    // Send frames at ~5 FPS (enough for gesture tension without killing bandwidth)
    const intervalId = window.setInterval(sendFrame, 200); 
    
    this.streamCleanup = () => {
      clearInterval(intervalId);
    };
  }

  async disconnect() {
    if (this.streamCleanup) {
      this.streamCleanup();
      this.streamCleanup = null;
    }
    // We can't explicitly "close" the session object easily in the current SDK version 
    // without just letting it go out of scope or if the server closes it.
    // Ideally we would call session.close() if available on the session object.
    // For now we just stop streaming.
    this.sessionPromise = null;
    this.onStatusChange(false);
  }
}
