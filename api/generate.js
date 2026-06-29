export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { propDetails } = req.body;

  if (!propDetails) {
    return res.status(400).json({ error: 'Missing property details' });
  }

  const parts = propDetails.split('|').reduce((acc, part) => {
    const [k, v] = part.split(':').map(s => s.trim());
    acc[k] = v;
    return acc;
  }, {});

  const bhk = parts['Property'] || '';
  const location = parts['Location'] || '';

  const prompt = `You are an expert Indian real estate copywriter. Given property details, write 6 distinct property descriptions. Reply ONLY with a valid JSON object — no markdown, no preamble, no explanation outside the JSON.

Property details: ${propDetails}

Return exactly this JSON structure:
{
  "mb": "MagicBricks style — professional and factual tone, 80-100 words, clearly mentions BHK, area, furnishing, price, and location, ends with a strong call-to-action like 'Schedule a visit today'",
  "na": "99acres style — slightly warmer tone than MagicBricks, 80-100 words, highlights neighbourhood connectivity (IT hubs, metro, schools, malls), ends with contact prompt",
  "wa": "WhatsApp message — casual and friendly, uses line breaks after each detail for easy reading, 60-80 words, starts with 🏠 emoji, bullet-point key specs, ends with 'Call/WhatsApp for more details!'",
  "ig": "Instagram caption — trendy and aspirational lifestyle tone, 50-70 words total, 1-2 emojis used naturally within text (not at end), followed by a blank line, then 6-8 relevant hashtags like #BengaluruHomes #3BHK",
  "lux": "Luxury version — sophisticated and evocative vocabulary, paints a lifestyle picture, never mentions price directly, uses phrases like 'curated for the discerning few', 120-140 words, no bullet points",
  "seo": "SEO version — naturally weaves in keywords like '${bhk} in ${location}', 'buy flat in ${location}', 'ready to move', 120-140 words, structured with a clear intro, body with amenities, and closing CTA"
}`;

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 2000,
        messages: [{ role: 'user', content: prompt }]
      })
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({ error: data.error?.message || 'API error' });
    }

    const raw = data.content?.find(b => b.type === 'text')?.text || '{}';
    const clean = raw.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(clean);

    return res.status(200).json(parsed);
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Server error' });
  }
}
