export interface KeywordMetric {
  keyword: string;
  count: number;
  density: number; // percentage e.g. 1.8
  status: 'low' | 'optimal' | 'high';
}

export interface ReadabilityMetrics {
  score: number; // 0-100
  grade: string;
  avgWordsPerSentence: number;
  totalSentences: number;
  totalParagraphs: number;
  notes: string[];
}

export interface SEOAnalysisResult {
  overallScore: number; // 0-100
  grade: 'Excellent' | 'Good' | 'Needs Improvement' | 'Poor';
  wordCount: number;
  characterCount: number;
  keywordDensity: KeywordMetric[];
  titleSuggestions: string[];
  metaDescriptionSuggestions: string[];
  readability: ReadabilityMetrics;
  recommendations: { priority: 'high' | 'medium' | 'low'; text: string }[];
}

const STOPWORDS = new Set([
  'a', 'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and', 'any', 'are', 'as', 'at',
  'be', 'because', 'been', 'before', 'being', 'below', 'between', 'both', 'but', 'by', 'can', 'did',
  'do', 'does', 'doing', 'don', 'down', 'during', 'each', 'few', 'for', 'from', 'further', 'had',
  'has', 'have', 'having', 'he', 'her', 'here', 'hers', 'herself', 'him', 'himself', 'his', 'how',
  'i', 'if', 'in', 'into', 'is', 'it', 'its', 'itself', 'just', 'me', 'more', 'most', 'my', 'myself',
  'no', 'nor', 'not', 'now', 'of', 'off', 'on', 'once', 'only', 'or', 'other', 'our', 'ours', 'ourselves',
  'out', 'over', 'own', 'same', 'she', 'should', 'so', 'some', 'such', 'than', 'that', 'the', 'their',
  'theirs', 'them', 'themselves', 'then', 'there', 'these', 'they', 'this', 'those', 'through', 'to',
  'too', 'under', 'until', 'up', 'very', 'was', 'we', 'were', 'what', 'when', 'where', 'which', 'while',
  'who', 'whom', 'why', 'with', 'you', 'your', 'yours', 'yourself', 'yourselves',
  // Common Bengali stopwords
  'এই', 'সেই', 'একটি', 'এবং', 'ও', 'করে', 'করা', 'হবে', 'হয়', 'হয়ে', 'থেকে', 'দ্বারা', 'জন্য', 'না', 'কি', 'কী'
]);

export const analyzeSEO = (title: string, content: string): SEOAnalysisResult => {
  const fullText = `${title} ${content}`.trim();
  const words = fullText.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
  const totalWords = words.length;
  const characterCount = fullText.length;

  // 1. Keyword Density Analysis
  const frequencyMap: Record<string, number> = {};
  for (const w of words) {
    if (w.length >= 3 && !STOPWORDS.has(w)) {
      frequencyMap[w] = (frequencyMap[w] || 0) + 1;
    }
  }

  const sortedKeywords = Object.entries(frequencyMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);

  const keywordDensity: KeywordMetric[] = sortedKeywords.map(([kw, count]) => {
    const density = totalWords > 0 ? Number(((count / totalWords) * 100).toFixed(1)) : 0;
    let status: 'low' | 'optimal' | 'high' = 'optimal';
    if (density < 0.8) status = 'low';
    else if (density > 3.0) status = 'high';
    return {
      keyword: kw,
      count,
      density,
      status,
    };
  });

  // 2. Readability Analysis
  const sentences = content.split(/[.!?।\n]+/).filter((s) => s.trim().length > 0);
  const totalSentences = Math.max(1, sentences.length);
  const paragraphs = content.split(/\n\s*\n/).filter((p) => p.trim().length > 0);
  const totalParagraphs = Math.max(1, paragraphs.length);
  const avgWordsPerSentence = Math.round(totalWords / totalSentences);

  let readabilityScore = 75;
  const readabilityNotes: string[] = [];

  if (avgWordsPerSentence > 22) {
    readabilityScore -= 20;
    readabilityNotes.push('Average sentence length is high (>22 words). Consider shortening sentences for better web clarity.');
  } else if (avgWordsPerSentence >= 10 && avgWordsPerSentence <= 18) {
    readabilityScore += 15;
    readabilityNotes.push('Sentence pacing is optimal (10-18 words per sentence), ideal for high retention.');
  } else {
    readabilityNotes.push('Short punchy sentences keep reader momentum active.');
  }

  if (totalParagraphs >= 3) {
    readabilityScore += 10;
    readabilityNotes.push(`Well-structured with ${totalParagraphs} distinct paragraph sections.`);
  }

  readabilityScore = Math.min(100, Math.max(20, readabilityScore));
  let readabilityGrade = 'Easy to Read';
  if (readabilityScore >= 80) readabilityGrade = 'Very Easy & Engaging';
  else if (readabilityScore >= 60) readabilityGrade = 'Standard / Professional';
  else readabilityGrade = 'Complex / Dense';

  // 3. Overall SEO Score Computation
  let score = 20; // Base score
  const recommendations: { priority: 'high' | 'medium' | 'low'; text: string }[] = [];

  // Content Length
  if (totalWords >= 900) {
    score += 25;
  } else if (totalWords >= 500) {
    score += 18;
  } else if (totalWords >= 250) {
    score += 10;
    recommendations.push({
      priority: 'medium',
      text: 'Expand length to 600+ words to cover the topic more authoritatively for search rankings.',
    });
  } else {
    recommendations.push({
      priority: 'high',
      text: 'Content length is under 250 words. Search engines favor comprehensive, deep-dive resources.',
    });
  }

  // Heading Structure (H1, H2, H3)
  const hasH1 = /#\s+/.test(content);
  const hasH2 = /##\s+/.test(content);
  const hasBullets = /[-*]\s+/.test(content);

  if (hasH1 && hasH2) {
    score += 20;
  } else if (hasH2) {
    score += 14;
    recommendations.push({
      priority: 'medium',
      text: 'Add a distinct H1 headline at the very top of your article.',
    });
  } else {
    score += 5;
    recommendations.push({
      priority: 'high',
      text: 'Organize your content with clear H2 and H3 subheadings for Google Rich Snippets.',
    });
  }

  if (hasBullets) {
    score += 10;
  } else {
    recommendations.push({
      priority: 'low',
      text: 'Include bulleted lists or key takeaway callouts to improve mobile scannability.',
    });
  }

  // Title Optimization
  const titleLen = title.length;
  if (titleLen >= 40 && titleLen <= 65) {
    score += 15;
  } else if (titleLen > 65) {
    score += 8;
    recommendations.push({
      priority: 'medium',
      text: `Title is ${titleLen} characters. Search engines typically truncate titles above 60 characters.`,
    });
  } else {
    score += 5;
    recommendations.push({
      priority: 'high',
      text: 'Title is too short. Use 45-60 characters with your primary keyword for higher CTR.',
    });
  }

  // Keyword Density Evaluation
  const primaryKw = keywordDensity[0];
  if (primaryKw && primaryKw.density >= 1.0 && primaryKw.density <= 2.8) {
    score += 10;
  } else if (primaryKw && primaryKw.density > 3.0) {
    recommendations.push({
      priority: 'high',
      text: `Warning: Keyword "${primaryKw.keyword}" density is ${primaryKw.density}%. Lower it under 2.5% to avoid keyword stuffing penalties.`,
    });
  }

  score = Math.min(100, Math.max(10, score));

  let grade: 'Excellent' | 'Good' | 'Needs Improvement' | 'Poor' = 'Good';
  if (score >= 85) grade = 'Excellent';
  else if (score >= 70) grade = 'Good';
  else if (score >= 50) grade = 'Needs Improvement';
  else grade = 'Poor';

  // 4. Generate High-CTR Title Suggestions
  const cleanTopic = title.replace(/^(blog:|email:|guide:|script:)/i, '').trim();
  const kwName = primaryKw ? primaryKw.keyword : cleanTopic;
  const capitalizedKw = kwName.charAt(0).toUpperCase() + kwName.slice(1);

  const titleSuggestions = [
    `${capitalizedKw}: The Complete Step-by-Step Guide for 2026`,
    `How to Master ${capitalizedKw} in 5 Proven Steps`,
    `The Ultimate Checklist for ${cleanTopic} (Expert Insights)`,
    `Why Most People Fail at ${capitalizedKw} (And How to Win)`,
    `10 Game-Changing Strategies for ${capitalizedKw} You Must Know`,
  ];

  // 5. Generate Search-Optimized Meta Descriptions
  const firstSentence = sentences[0] || `Discover everything you need to know about ${cleanTopic}.`;
  const cleanSnippet = firstSentence.replace(/[#*`_]/g, '').trim().slice(0, 100);

  const metaDescriptionSuggestions = [
    `Learn the best strategies for ${cleanTopic}. ${cleanSnippet}... Read our actionable guide to boost your results today!`,
    `Looking to master ${cleanTopic}? Here is the step-by-step framework to scale your workflow with proven, battle-tested methods.`,
    `Discover ${cleanTopic}: key takeaways, real-world examples, and actionable advice to accelerate your growth now.`,
  ];

  return {
    overallScore: score,
    grade,
    wordCount: totalWords,
    characterCount,
    keywordDensity,
    titleSuggestions,
    metaDescriptionSuggestions,
    readability: {
      score: readabilityScore,
      grade: readabilityGrade,
      avgWordsPerSentence,
      totalSentences,
      totalParagraphs,
      notes: readabilityNotes,
    },
    recommendations,
  };
};
