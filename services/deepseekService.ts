const getApiKey = () => {
  return localStorage.getItem('wenote_deepseek_api_key') || process.env.DEEPSEEK_API_KEY || '';
};

interface GenerateContentResponse {
  choices: Array<{
    message: {
      content: string;
    };
  }>;
}

export const polishText = async (text: string, instruction: string): Promise<string> => {
  const apiKey = getApiKey();
  if (!apiKey) throw new Error("DeepSeek API Key missing");

  try {
    const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          { role: 'system', content: instruction },
          { role: 'user', content: text },
        ],
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'DeepSeek API request failed');
    }

    const data: GenerateContentResponse = await response.json();
    return data.choices[0]?.message?.content || text;
  } catch (error) {
    console.error("DeepSeek Error:", error);
    throw error;
  }
};

export const generateTitle = async (content: string): Promise<string> => {
  const apiKey = getApiKey();
  if (!apiKey) throw new Error("DeepSeek API Key missing");

  try {
    const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          {
            role: 'system',
            content: 'You are a title generator for WeChat articles. Generate ONLY a catchy, click-worthy title under 20 Chinese characters. Return ONLY the title, no explanations.'
          },
          {
            role: 'user',
            content: `Generate a title for this content:\n\n${content.substring(0, 500)}`
          },
        ],
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'DeepSeek API request failed');
    }

    const data: GenerateContentResponse = await response.json();
    return data.choices[0]?.message?.content?.replace(/["«»""''【】]/g, '').trim() || "Untitled Note";
  } catch (error) {
    console.error("DeepSeek Error:", error);
    return "Untitled Note";
  }
};