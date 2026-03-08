export interface User {
  id: number;
  email: string;
  preferences: any;
  credits: number;
}

export const authService = {
  async signup(email: string, password: string): Promise<User> {
    const res = await fetch("/api/auth/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Signup failed");
    return data.user;
  },

  async login(email: string, password: string): Promise<User> {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Login failed");
    return data.user;
  },

  async logout(): Promise<void> {
    await fetch("/api/auth/logout", { method: "POST" });
  },

  async me(): Promise<User | null> {
    const res = await fetch("/api/auth/me");
    if (!res.ok) return null;
    const data = await res.json();
    return data.user;
  },

  async saveVideo(video: { title: string; url: string; script: any; cost?: number }): Promise<void> {
    const res = await fetch("/api/videos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(video),
    });
    if (!res.ok) throw new Error("Failed to save video");
  },

  async getVideos(): Promise<any[]> {
    const res = await fetch("/api/videos");
    if (!res.ok) throw new Error("Failed to fetch videos");
    const data = await res.json();
    return data.videos;
  },

  async savePreferences(preferences: any): Promise<void> {
    const res = await fetch("/api/preferences", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ preferences }),
    });
    if (!res.ok) throw new Error("Failed to save preferences");
  },

  async getYouTubeAuthUrl(): Promise<string> {
    const res = await fetch("/api/auth/youtube/url");
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to get YouTube auth URL");
    return data.url;
  },

  async uploadToYouTube(videoUrl: string, title: string, description: string): Promise<string> {
    const res = await fetch("/api/youtube/upload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ videoUrl, title, description }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "YouTube upload failed");
    return data.videoId;
  },

  async addCredits(amount: number): Promise<number> {
    const res = await fetch("/api/credits/add", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to add credits");
    return data.credits;
  }
};
