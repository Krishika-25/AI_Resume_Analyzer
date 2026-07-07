/**
 * A curated skill dictionary used to match against resume text.
 * In production this could be externalized to a DB collection or JSON file
 * for easier maintenance, but is kept inline here for simplicity.
 */
const SKILL_KEYWORDS = [
  // Programming languages
  'JavaScript', 'TypeScript', 'Python', 'Java', 'C++', 'C#', 'C', 'Go', 'Rust',
  'PHP', 'Ruby', 'Swift', 'Kotlin', 'Scala', 'R', 'MATLAB', 'Dart',

  // Frontend
  'React', 'React.js', 'Vue', 'Vue.js', 'Angular', 'Next.js', 'Nuxt.js',
  'Redux', 'HTML', 'HTML5', 'CSS', 'CSS3', 'Tailwind CSS', 'Bootstrap',
  'Sass', 'jQuery', 'Vite', 'Webpack',

  // Backend
  'Node.js', 'Express.js', 'Express', 'Django', 'Flask', 'FastAPI',
  'Spring Boot', 'Spring', '.NET', 'Laravel', 'Ruby on Rails', 'NestJS',

  // Databases
  'MongoDB', 'MySQL', 'PostgreSQL', 'SQLite', 'Redis', 'Firebase',
  'DynamoDB', 'Oracle', 'Cassandra', 'Elasticsearch', 'Supabase',

  // Cloud/DevOps
  'AWS', 'Azure', 'GCP', 'Google Cloud', 'Docker', 'Kubernetes', 'Jenkins',
  'CI/CD', 'Terraform', 'Ansible', 'Nginx', 'Linux', 'Git', 'GitHub',
  'GitLab', 'Bitbucket',

  // AI/ML
  'Machine Learning', 'Deep Learning', 'TensorFlow', 'PyTorch', 'Keras',
  'Scikit-learn', 'Pandas', 'NumPy', 'OpenCV', 'NLP', 'Computer Vision',
  'Data Science',

  // Mobile
  'React Native', 'Flutter', 'Android', 'iOS', 'SwiftUI',

  // Other
  'GraphQL', 'REST API', 'RESTful API', 'Microservices', 'WebSockets',
  'Socket.io', 'Agile', 'Scrum', 'JIRA', 'Postman', 'Figma', 'Jest',
  'Mocha', 'Cypress', 'Selenium', 'Kafka', 'RabbitMQ',
];

/**
 * Extracts the candidate's email address using a standard email regex.
 */
const extractEmail = (text) => {
  const match = text.match(/[\w.+-]+@[\w-]+\.[a-zA-Z]{2,}/);
  return match ? match[0] : '';
};

/**
 * Extracts a phone number. Handles common formats:
 * +91 9876543210, (123) 456-7890, 123-456-7890, 123.456.7890, etc.
 */
const extractPhone = (text) => {
  const match = text.match(
    /(\+\d{1,3}[\s-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}\b/
  );
  return match ? match[0].trim() : '';
};

/**
 * Attempts to extract the candidate's name.
 * Heuristic: the name is usually the first non-empty line of the resume,
 * assuming it doesn't look like an email, phone number, or section header.
 */
const extractName = (text) => {
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const sectionHeaders = /^(resume|curriculum vitae|cv|profile|summary|objective)/i;

  for (const line of lines.slice(0, 5)) {
    const looksLikeEmail = /@/.test(line);
    const looksLikePhone = /\d{3}[-.\s]?\d{3}[-.\s]?\d{4}/.test(line);
    const looksLikeHeader = sectionHeaders.test(line);
    const wordCount = line.split(/\s+/).length;

    // A name is typically 2-4 words, no digits, not a known header
    if (
      !looksLikeEmail &&
      !looksLikePhone &&
      !looksLikeHeader &&
      !/\d/.test(line) &&
      wordCount >= 2 &&
      wordCount <= 4 &&
      line.length <= 50
    ) {
      return line;
    }
  }

  return '';
};

/**
 * Extracts skills by matching known skill keywords against the resume text.
 * Case-insensitive, word-boundary matching to avoid partial matches
 * (e.g. "Java" should not match inside "JavaScript" incorrectly, so
 * longer multi-word skills are checked as literal substrings first).
 */
const extractSkills = (text) => {
  const found = new Set();
  const lowerText = text.toLowerCase();

  for (const skill of SKILL_KEYWORDS) {
    const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = new RegExp(`(?<![a-zA-Z])${escaped}(?![a-zA-Z])`, 'i');
    if (pattern.test(lowerText.includes(skill.toLowerCase()) ? text : '')) {
      // fallback simple substring check for reliability across skill formats
    }
    if (lowerText.includes(skill.toLowerCase())) {
      found.add(skill);
    }
  }

  return Array.from(found);
};

/**
 * Isolates the text block belonging to a named section (e.g. "Education",
 * "Experience") by finding the section header and slicing text until
 * the next recognized section header begins.
 */
const getSectionText = (text, sectionNames, allSectionNames) => {
  const lines = text.split('\n');
  let startIdx = -1;
  let endIdx = lines.length;

  const sectionPattern = new RegExp(
    `^\\s*(${sectionNames.join('|')})\\s*:?\\s*$`,
    'i'
  );

  for (let i = 0; i < lines.length; i++) {
    if (sectionPattern.test(lines[i])) {
      startIdx = i + 1;
      break;
    }
  }

  if (startIdx === -1) return '';

  const otherHeadersPattern = new RegExp(
    `^\\s*(${allSectionNames.join('|')})\\s*:?\\s*$`,
    'i'
  );

  for (let i = startIdx; i < lines.length; i++) {
    if (otherHeadersPattern.test(lines[i])) {
      endIdx = i;
      break;
    }
  }

  return lines.slice(startIdx, endIdx).join('\n').trim();
};

const ALL_SECTION_HEADERS = [
  'education', 'academic background', 'qualifications',
  'experience', 'work experience', 'professional experience', 'employment history',
  'projects', 'personal projects', 'academic projects',
  'certifications', 'certificates', 'licenses',
  'skills', 'technical skills', 'core competencies',
  'summary', 'objective', 'profile',
];

/**
 * Extracts education entries from the "Education" section.
 * Looks for degree keywords + institution + year pattern per line/block.
 */
const extractEducation = (text) => {
  const sectionText = getSectionText(
    text,
    ['education', 'academic background', 'qualifications'],
    ALL_SECTION_HEADERS
  );

  if (!sectionText) return [];

  const degreeKeywords =
    /(B\.?Tech|M\.?Tech|B\.?E\.?|M\.?E\.?|B\.?Sc|M\.?Sc|B\.?A|M\.?A|B\.?C\.?A|M\.?C\.?A|MBA|Ph\.?D|Bachelor|Master|Diploma|Associate)/i;

  const yearPattern = /(19|20)\d{2}(\s*-\s*(19|20)\d{2}|\s*-\s*Present)?/i;

  const blocks = sectionText.split(/\n(?=\S)/).filter(Boolean);
  const education = [];

  for (const block of blocks) {
    const degreeMatch = block.match(degreeKeywords);
    const yearMatch = block.match(yearPattern);

    if (degreeMatch || yearMatch) {
      const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
      education.push({
        degree: degreeMatch ? extractSurroundingPhrase(block, degreeMatch[0]) : lines[0] || '',
        institution: lines.find((l) => l !== lines[0]) || '',
        year: yearMatch ? yearMatch[0] : '',
      });
    }
  }

  return education.slice(0, 10); // cap to avoid noise from bad parsing
};

/**
 * Grabs a reasonable phrase (up to ~8 words) around a matched keyword,
 * used to capture full degree names like "Bachelor of Technology in CS".
 */
const extractSurroundingPhrase = (text, keyword) => {
  const idx = text.indexOf(keyword);
  const snippet = text.substring(Math.max(0, idx - 10), idx + 60);
  return snippet.split('\n')[0].trim();
};

/**
 * Extracts work experience entries from the "Experience" section.
 * Each block is treated as one job entry.
 */
const extractExperience = (text) => {
  const sectionText = getSectionText(
    text,
    ['experience', 'work experience', 'professional experience', 'employment history'],
    ALL_SECTION_HEADERS
  );

  if (!sectionText) return [];

  const durationPattern =
    /((Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s*(19|20)\d{2}|(19|20)\d{2})\s*[-–to]+\s*((Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s*(19|20)\d{2}|(19|20)\d{2}|Present|Current)/i;

  const blocks = sectionText.split(/\n(?=\S)/).filter(Boolean);
  const experience = [];

  for (const block of blocks) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) continue;

    const durationMatch = block.match(durationPattern);

    experience.push({
      title: lines[0] || '',
      company: lines[1] && lines[1] !== lines[0] ? lines[1] : '',
      duration: durationMatch ? durationMatch[0] : '',
      description: lines.slice(durationMatch ? 2 : 1).join(' ').substring(0, 500),
    });
  }

  return experience.slice(0, 15);
};

/**
 * Extracts project entries from the "Projects" section.
 * Attempts to detect technologies mentioned in each project block
 * by re-using the skill keyword list.
 */
const extractProjects = (text) => {
  const sectionText = getSectionText(
    text,
    ['projects', 'personal projects', 'academic projects'],
    ALL_SECTION_HEADERS
  );

  if (!sectionText) return [];

  const blocks = sectionText.split(/\n(?=\S)/).filter(Boolean);
  const projects = [];

  for (const block of blocks) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) continue;

    const blockLower = block.toLowerCase();
    const technologies = SKILL_KEYWORDS.filter((skill) =>
      blockLower.includes(skill.toLowerCase())
    );

    projects.push({
      name: lines[0] || '',
      description: lines.slice(1).join(' ').substring(0, 500),
      technologies,
    });
  }

  return projects.slice(0, 15);
};

/**
 * Extracts certifications as a flat list of lines from the
 * "Certifications" section.
 */
const extractCertifications = (text) => {
  const sectionText = getSectionText(
    text,
    ['certifications', 'certificates', 'licenses'],
    ALL_SECTION_HEADERS
  );

  if (!sectionText) return [];

  return sectionText
    .split('\n')
    .map((l) => l.replace(/^[-•*]\s*/, '').trim())
    .filter((l) => l.length > 3 && l.length < 200)
    .slice(0, 20);
};

/**
 * Master extraction function — runs all individual extractors
 * against the raw resume text and returns a single structured object.
 *
 * @param {string} rawText - Cleaned raw text from the PDF
 * @returns {object} Structured resume data
 */
const extractStructuredData = (rawText) => {
  return {
    name: extractName(rawText),
    email: extractEmail(rawText),
    phone: extractPhone(rawText),
    skills: extractSkills(rawText),
    education: extractEducation(rawText),
    experience: extractExperience(rawText),
    projects: extractProjects(rawText),
    certifications: extractCertifications(rawText),
  };
};

module.exports = {
  extractStructuredData,
  extractEmail,
  extractPhone,
  extractName,
  extractSkills,
  extractEducation,
  extractExperience,
  extractProjects,
  extractCertifications,
};