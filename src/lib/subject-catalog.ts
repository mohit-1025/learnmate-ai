/**
 * Broad fallback catalog for subject suggestions. When an AI key is configured
 * the suggestions API expands beyond this list; without one, these names keep
 * the picker useful for nearly any field of study.
 */
export const SUBJECT_CATALOG: string[] = [
  // School core
  "Mathematics", "Algebra", "Geometry", "Trigonometry", "Calculus", "Statistics", "Probability",
  "Physics", "Chemistry", "Organic Chemistry", "Inorganic Chemistry", "Physical Chemistry",
  "Biology", "Botany", "Zoology", "Genetics", "Biotechnology", "Environmental Science",
  "English Literature", "English Grammar", "Hindi", "Sanskrit", "History", "Geography", "Civics",
  "Economics", "Accountancy", "Business Studies", "Computer Science", "Information Technology",
  "Physical Education", "General Knowledge", "Current Affairs", "Reasoning", "Quantitative Aptitude",
  "Logical Reasoning", "Verbal Ability", "Ethics", "Psychology", "Sociology",
  // University science
  "Astronomy", "Astrophysics", "Cosmology", "Quantum Mechanics", "Classical Mechanics",
  "Electromagnetism", "Optics", "Thermodynamics", "Statistical Mechanics", "Relativity",
  "Nuclear Physics", "Particle Physics", "Analytical Chemistry", "Biochemistry", "Microbiology",
  "Molecular Biology", "Cell Biology", "Ecology", "Neuroscience", "Geology", "Meteorology",
  "Oceanography", "Climate Science", "Environmental Engineering", "Materials Science",
  "Nanotechnology", "Forensic Science", "Marine Biology", "Astrobiology", "Paleontology",
  // Mathematics & data
  "Linear Algebra", "Discrete Mathematics", "Number Theory", "Differential Equations",
  "Operations Research", "Game Theory", "Actuarial Science", "Data Science", "Data Analysis",
  "Data Engineering", "Big Data", "Data Visualization", "Business Analytics", "Machine Learning",
  "Deep Learning", "Artificial Intelligence", "Natural Language Processing", "Computer Vision",
  "Reinforcement Learning", "Data Structures & Algorithms", "Cryptography",
  // Engineering
  "Civil Engineering", "Mechanical Engineering", "Electrical Engineering", "Electronics Engineering",
  "Chemical Engineering", "Aerospace Engineering", "Robotics", "Mechatronics",
  "Automobile Engineering", "Industrial Engineering", "Mining Engineering", "Petroleum Engineering",
  "Metallurgy", "Renewable Energy", "Solar Energy", "Nuclear Engineering", "Marine Engineering",
  "Aviation", "VLSI Design", "Embedded Systems", "Digital Electronics", "Signals and Systems",
  "Control Systems", "Microprocessors", "3D Printing", "Drone Technology",
  // Computing
  "Programming", "Python Programming", "Java Programming", "C Programming", "C++ Programming",
  "JavaScript", "TypeScript", "Web Development", "Frontend Development", "Backend Development",
  "Full Stack Development", "React", "Next.js", "Node.js", "Databases", "SQL",
  "Operating Systems", "Computer Networks", "Cybersecurity", "Ethical Hacking",
  "Penetration Testing", "Network Security", "Cyber Forensics", "Cloud Computing", "DevOps",
  "Mobile App Development", "Game Development", "Blockchain", "Internet of Things",
  "Software Engineering", "Information Systems", "Theory of Computation",
  // Business & finance
  "Microeconomics", "Macroeconomics", "Indian Economy", "Business Management", "Entrepreneurship",
  "Startup Management", "Marketing", "Digital Marketing", "SEO", "Social Media Marketing",
  "E-commerce", "Finance", "Stock Market", "Investing", "Personal Finance", "Banking",
  "Insurance", "Taxation", "Auditing", "Corporate Governance", "Human Resource Management",
  "Operations Management", "Supply Chain Management", "Project Management", "Real Estate",
  "Hospitality Management", "Travel and Tourism", "Event Management", "Leadership",
  "Negotiation", "Public Administration",
  // Humanities & social sciences
  "Philosophy", "Logic", "Critical Thinking", "Ancient History", "Medieval History",
  "Modern History", "World History", "Indian History", "Art History", "Anthropology",
  "Archaeology", "Political Science", "International Relations", "Diplomacy", "International Law",
  "Constitutional Law", "Criminal Law", "Environmental Law", "Labour Law", "Human Rights",
  "Gender Studies", "Peace Studies", "Religious Studies", "Comparative Religion", "Mythology",
  "Folklore", "Linguistics", "Creative Writing", "Content Writing", "Journalism",
  "Mass Communication", "Media Studies", "Public Relations", "Advertising", "Film Studies",
  "Theatre", "Social Work", "NGO Management", "Education", "Pedagogy", "Special Education",
  "Early Childhood Education", "Library Science", "Criminology", "Defence Studies", "Governance",
  // Languages
  "French", "Spanish", "German", "Japanese", "Mandarin Chinese", "Arabic", "Latin", "Korean",
  "Russian", "Portuguese", "Italian", "Tamil", "Telugu", "Bengali", "Marathi", "Gujarati",
  // Arts & music
  "Visual Arts", "Drawing", "Painting", "Sculpture", "Photography", "Graphic Design",
  "UI/UX Design", "Animation", "Interior Design", "Product Design", "Industrial Design",
  "Fashion Design", "Textile Design", "Architecture", "Landscape Architecture", "Urban Planning",
  "Music Theory", "Music History", "Music Production", "Guitar", "Piano", "Singing", "Dance",
  "Ethnomusicology", "Calligraphy", "Origami", "Woodworking",
  // Health & lifestyle
  "Anatomy", "Physiology", "Medicine", "Pharmacology", "Nursing", "Public Health", "Nutrition",
  "Sports Science", "Fitness Training", "Yoga", "First Aid", "Disaster Management",
  "Veterinary Science", "Dairy Science", "Home Science", "Cooking", "Baking",
  "Beauty and Cosmetology",
  // Vocational & applied
  "Agriculture", "Horticulture", "Animal Husbandry", "Fisheries", "Forestry", "Food Technology",
  "Construction Management", "Surveying", "Quantity Surveying", "Nautical Science",
  "Business Communication", "Public Speaking", "Time Management", "Study Skills",
  "Memory Techniques", "Speed Reading", "Chess", "Puzzle Solving", "Gardening",
];

function normalize(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

/** Rank catalog matches: prefix first, then word-prefix, then substring. */
export function searchCatalog(query: string, limit = 10): string[] {
  const q = normalize(query);
  if (q.length < 2) return [];
  const scored: { name: string; rank: number }[] = [];
  for (const name of SUBJECT_CATALOG) {
    const lower = name.toLowerCase();
    let rank = -1;
    if (lower.startsWith(q)) rank = 0;
    else if (lower.split(/[\s&]+/).some((word) => word.startsWith(q))) rank = 1;
    else if (lower.includes(q)) rank = 2;
    if (rank >= 0) scored.push({ name, rank });
  }
  scored.sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name));
  return scored.slice(0, limit).map((s) => s.name);
}
