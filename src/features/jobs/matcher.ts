import type { ResumeAnalysis } from "../resume/analyzer";

export type SkillCategory = "Frontend"|"Backend"|"Database"|"Cloud & DevOps"|"Computer science"|"Testing"|"Data & AI"|"Tools"|"Mobile";
export interface SkillRequirement { name:string; category:SkillCategory; preferred:boolean; matched:boolean; evidence:string; }
export interface JobMatchResult {
  score:number|null; label:string; confidence:"low"|"medium"|"high";
  detectedCount:number; requiredCount:number; preferredCount:number;
  matchedRequired:number; matchedPreferred:number; skills:SkillRequirement[];
  missingRequired:string[]; missingPreferred:string[]; evidenceSections:string[];
  evidenceNotes:string[]; recommendations:string[]; limitations:string[];
}
type SkillDef={name:string;category:SkillCategory;aliases:string[]};
const CATALOG:SkillDef[]=[
{name:"JavaScript",category:"Frontend",aliases:["javascript","js"]},{name:"TypeScript",category:"Frontend",aliases:["typescript","ts"]},
{name:"React",category:"Frontend",aliases:["react","react.js","reactjs"]},{name:"Next.js",category:"Frontend",aliases:["next.js","nextjs"]},
{name:"Angular",category:"Frontend",aliases:["angular"]},{name:"Vue",category:"Frontend",aliases:["vue","vue.js","vuejs"]},
{name:"HTML",category:"Frontend",aliases:["html","html5"]},{name:"CSS",category:"Frontend",aliases:["css","css3"]},
{name:"Tailwind CSS",category:"Frontend",aliases:["tailwind","tailwind css"]},{name:"Bootstrap",category:"Frontend",aliases:["bootstrap"]},
{name:"Node.js",category:"Backend",aliases:["node.js","nodejs"]},{name:"Express",category:"Backend",aliases:["express","express.js"]},
{name:"Java",category:"Backend",aliases:["java"]},{name:"Spring Boot",category:"Backend",aliases:["spring boot"]},
{name:"Python",category:"Backend",aliases:["python","python3"]},{name:"C++",category:"Backend",aliases:["c++","cpp"]},
{name:"C#",category:"Backend",aliases:["c#","c sharp"]},{name:"Go",category:"Backend",aliases:["golang","go language"]},
{name:"Rust",category:"Backend",aliases:["rust"]},{name:"PHP",category:"Backend",aliases:["php"]},
{name:"REST API",category:"Backend",aliases:["rest api","rest apis","restful api"]},{name:"GraphQL",category:"Backend",aliases:["graphql"]},
{name:"Microservices",category:"Backend",aliases:["microservices","microservice architecture"]},
{name:"PostgreSQL",category:"Database",aliases:["postgresql","postgres"]},{name:"MySQL",category:"Database",aliases:["mysql"]},
{name:"MongoDB",category:"Database",aliases:["mongodb","mongo db"]},{name:"SQLite",category:"Database",aliases:["sqlite"]},
{name:"Redis",category:"Database",aliases:["redis"]},{name:"SQL",category:"Database",aliases:["sql"]},
{name:"Supabase",category:"Database",aliases:["supabase"]},{name:"Firebase",category:"Database",aliases:["firebase"]},
{name:"Prisma",category:"Database",aliases:["prisma"]},{name:"Docker",category:"Cloud & DevOps",aliases:["docker","containerization"]},
{name:"Kubernetes",category:"Cloud & DevOps",aliases:["kubernetes","k8s"]},{name:"AWS",category:"Cloud & DevOps",aliases:["aws","amazon web services"]},
{name:"Azure",category:"Cloud & DevOps",aliases:["azure"]},{name:"Google Cloud",category:"Cloud & DevOps",aliases:["google cloud","gcp"]},
{name:"Linux",category:"Cloud & DevOps",aliases:["linux"]},{name:"CI/CD",category:"Cloud & DevOps",aliases:["ci/cd","continuous integration","continuous delivery"]},
{name:"Data Structures",category:"Computer science",aliases:["data structures","data structure"]},{name:"Algorithms",category:"Computer science",aliases:["algorithms","algorithm design"]},
{name:"Object Oriented Programming",category:"Computer science",aliases:["object oriented programming","object-oriented programming","oop"]},
{name:"DBMS",category:"Computer science",aliases:["dbms","database management systems"]},{name:"Operating Systems",category:"Computer science",aliases:["operating systems","operating system"]},
{name:"Computer Networks",category:"Computer science",aliases:["computer networks"]},{name:"System Design",category:"Computer science",aliases:["system design","distributed systems design"]},
{name:"Jest",category:"Testing",aliases:["jest"]},{name:"Vitest",category:"Testing",aliases:["vitest"]},
{name:"Playwright",category:"Testing",aliases:["playwright"]},{name:"Cypress",category:"Testing",aliases:["cypress"]},
{name:"Selenium",category:"Testing",aliases:["selenium"]},{name:"Unit Testing",category:"Testing",aliases:["unit testing","unit tests"]},
{name:"Machine Learning",category:"Data & AI",aliases:["machine learning","ml"]},{name:"Deep Learning",category:"Data & AI",aliases:["deep learning"]},
{name:"Pandas",category:"Data & AI",aliases:["pandas"]},{name:"NumPy",category:"Data & AI",aliases:["numpy"]},
{name:"TensorFlow",category:"Data & AI",aliases:["tensorflow"]},{name:"PyTorch",category:"Data & AI",aliases:["pytorch"]},
{name:"Power BI",category:"Data & AI",aliases:["power bi"]},{name:"Tableau",category:"Data & AI",aliases:["tableau"]},
{name:"Excel",category:"Data & AI",aliases:["excel","microsoft excel"]},{name:"Git",category:"Tools",aliases:["git"]},
{name:"GitHub",category:"Tools",aliases:["github"]},{name:"Agile",category:"Tools",aliases:["agile"]},
{name:"Scrum",category:"Tools",aliases:["scrum"]},{name:"Jira",category:"Tools",aliases:["jira"]},
{name:"Postman",category:"Tools",aliases:["postman"]},{name:"Flutter",category:"Mobile",aliases:["flutter"]},
{name:"React Native",category:"Mobile",aliases:["react native"]},{name:"Android",category:"Mobile",aliases:["android development","android"]},
{name:"Kotlin",category:"Mobile",aliases:["kotlin"]},
];

function escapePattern(value:string):string { return value.replace(/[.*+?^$()|[\]\\]/g,"\\$&"); }
function contains(text:string,term:string):boolean { return new RegExp("(^|[^a-z0-9])"+escapePattern(term.toLowerCase())+"(?=$|[^a-z0-9])","i").test(text); }
function preferredNear(text:string,index:number,length:number):boolean {
  return /\b(preferred|preferably|nice to have|good to have|bonus|desirable|optional)\b/i.test(text.slice(Math.max(0,index-90),index+length+90));
}
function evidenceFor(skill:SkillDef,analysis:ResumeAnalysis):string {
  const found=analysis.sections.filter(section=>section.found&&skill.aliases.some(alias=>contains(section.preview,alias)));
  if(found.some(section=>section.key==="projects")) return "Also visible in Projects preview";
  if(found.some(section=>section.key==="experience")) return "Also visible in Experience preview";
  if(found.some(section=>section.key==="education")) return "Also visible in Education preview";
  return "Listed among detected resume skills";
}
export function matchJobToResume(description:string,analysis:ResumeAnalysis):JobMatchResult {
  const resumeSkills=analysis.skills.map(value=>value.toLowerCase().trim());
  const found:Array<SkillRequirement&{position:number}>=[];
  for(const skill of CATALOG) {
    let position=-1,preferred=false;
    for(const alias of skill.aliases) {
      const match=new RegExp("(^|[^a-z0-9])"+escapePattern(alias.toLowerCase())+"(?=$|[^a-z0-9])","i").exec(description);
      if(match&&(position===-1||match.index<position)){position=match.index;preferred=preferredNear(description,match.index,match[0].length);}
    }
    if(position<0) continue;
    const matched=resumeSkills.includes(skill.name.toLowerCase())||
      ((skill.name==="Data Structures"||skill.name==="Algorithms")&&resumeSkills.includes("data structures and algorithms"));
    found.push({name:skill.name,category:skill.category,preferred,matched,evidence:matched?evidenceFor(skill,analysis):"Not detected in the saved resume analysis",position});
  }
  const skills=found.sort((a,b)=>a.position-b.position).map(({position:_position,...skill})=>skill);
  const required=skills.filter(skill=>!skill.preferred),optional=skills.filter(skill=>skill.preferred);
  const matchedRequired=required.filter(skill=>skill.matched).length,matchedPreferred=optional.filter(skill=>skill.matched).length;
  const missingRequired=required.filter(skill=>!skill.matched).map(skill=>skill.name);
  const missingPreferred=optional.filter(skill=>!skill.matched).map(skill=>skill.name);
  const projects=analysis.sections.some(section=>section.key==="projects"&&section.found);
  const experience=analysis.sections.some(section=>section.key==="experience"&&section.found);
  const education=analysis.sections.some(section=>section.key==="education"&&section.found);
  const evidenceSections=[projects&&"Projects",experience&&"Experience",education&&"Education"].filter(Boolean) as string[];
  const impact=analysis.bulletCount?Math.min(1,(analysis.actionBulletCount/analysis.bulletCount)*.6+(analysis.quantifiedBulletCount/analysis.bulletCount)*.4):0;
  const requiredRatio=required.length?matchedRequired/required.length:skills.length?skills.filter(skill=>skill.matched).length/skills.length:0;
  const preferredRatio=optional.length?matchedPreferred/optional.length:1;
  const score=skills.length?Math.max(0,Math.min(100,Math.round(requiredRatio*70+preferredRatio*10+(evidenceSections.length/3)*15+impact*5))):null;
  const recommendations:string[]=[];
  if(missingRequired.length) recommendations.push("Prioritise "+missingRequired.slice(0,3).join(", ")+". Practise with these skills before adding them to your resume; only claim what you can demonstrate.");
  if(!projects) recommendations.push("Add a clearly labelled Projects section with your contribution, technologies used and a verifiable outcome.");
  else if(!skills.some(skill=>skill.matched&&skill.evidence.includes("Projects"))) recommendations.push("Make the technologies and your individual contribution explicit in project bullets.");
  if(analysis.bulletCount>0&&analysis.quantifiedBulletCount===0) recommendations.push("Where you have real evidence, quantify project outcomes such as users, records, latency, tests or time saved.");
  if(!experience&&!projects) recommendations.push("For a student or fresher profile, use academic or personal projects as evidence rather than inventing work experience.");
  if(!recommendations.length) recommendations.push("Your detected skills align with this description. Tailor your strongest project and experience bullets to the most important requirements.");
  const confidence=skills.length>=10&&description.length>=1200?"high":skills.length>=5?"medium":"low";
  return {
    score,label:score===null?"Not enough skill signals":score>=85?"Strong alignment":score>=70?"Good alignment":score>=50?"Partial alignment":"Significant gaps to address",
    confidence,detectedCount:skills.length,requiredCount:required.length,preferredCount:optional.length,
    matchedRequired,matchedPreferred,skills,missingRequired,missingPreferred,evidenceSections,
    evidenceNotes:[analysis.skills.length+" technical skills detected in the saved resume.",analysis.bulletCount+" bullets found; "+analysis.actionBulletCount+" start with action verbs.",analysis.quantifiedBulletCount+" bullets include a detectable metric."],
    recommendations:recommendations.slice(0,4),
    limitations:[
      "A skill is marked missing only when this vocabulary did not detect it; it may still appear under different wording.",
      "This is an explainable text-based estimate, not an employer ATS score or hiring prediction.",
      ...(skills.length<5?["Few recognizable skills were found in the job description, so this result has low signal and should be reviewed manually."]:[]),
    ],
  };
}
