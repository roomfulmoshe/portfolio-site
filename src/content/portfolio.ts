export const profile = {
  name: 'Moshe Shtaygrud',
  role: 'AI Engineer',
  location: 'Jersey City, NJ',
  intro:
    'I build and evaluate AI agents at Citibank. I’m also studying machine learning at Georgia Tech.',
  email: 'moshe@moshe-shtaygrud.com',
  github: 'https://github.com/roomfulmoshe',
  linkedin: 'https://www.linkedin.com/in/mosheshtaygrud',
  pdf: '/Moshe_Shtaygrud_resume.pdf',
}
export const about = [
  'At Citibank, I co-developed an AI agent that can trace a financial discrepancy to its source and recommend a fix in minutes.',
  'The agent I deployed at Dashline turned executives’ questions into SQL queries and dashboards. At Citi, the agent also has to decide what to ask next. I mapped investigation procedures into decision graphs so each result guides the next query.',
  'I built the evaluation tools that let domain experts follow an investigation step by step. When they spot a mistake, they can update the agent’s knowledge base and turn that case into a regression test.',
  'Outside work, I’m pursuing a master’s in computer science at Georgia Tech and building InkWell, an AI journal you can talk to. I paired semantic search with a knowledge graph that tracks change over time, so InkWell can remember both where you work now and who you worked with years ago.',
]
export type Project = {
  slug: string
  name: string
  tag: string
  stack: string
  detail: string
  highlights: { title: string; text: string }[]
  demo?: string
  source?: string
  access?: string
}
export const featuredProjects: Project[] = [
  {
    slug: 'commerce',
    name: 'AI Commerce & Operations',
    tag: 'Multimodal AI · Storefront & CRM',
    stack: 'OpenAI · Next.js · PostgreSQL · Stripe · Google Maps',
    detail:
      'I built a storefront and CRM with a customizable AI photo studio. A bilingual copilot drafts replies from verified order data, and a dispatch planner routes drivers around live traffic.',
    highlights: [
      {
        title: 'AI photography studio',
        text: 'From one photo, staff can generate catalog shots and ad cutouts with custom lighting, framing and backgrounds. I built the pipeline with OpenAI and added an alpha channel check to flag opaque cutouts.',
      },
      {
        title: 'Bilingual support copilot',
        text: 'I linked each inbox thread to its order. The copilot uses the conversation and verified order details to draft a structured reply in either language. Staff review and approve it before sending.',
      },
      {
        title: 'Catalog translation',
        text: 'I added two-way translation for product names and descriptions. The catalog editor validates the fields the model returns and shows each change for review before publication.',
      },
      {
        title: 'Checkout and inventory',
        text: 'I used PostgreSQL transactions to reserve stock during checkout and reconcile reservations with Stripe payments. The CRM brings order tracking, sales dashboards and customer conversations together.',
      },
      {
        title: 'Dispatch and proof of delivery',
        text: 'I integrated Google Maps Route Optimization with pickup schedules, delivery windows and unloading times. Drivers get traffic-aware arrival estimates and can record proof of delivery with GPS from their phones.',
      },
    ],
    access: 'Private repository',
  },
  {
    slug: 'inkwell',
    name: 'InkWell',
    tag: 'AI journal · Personal ontology',
    stack: 'Vector RAG · GraphRAG · Firestore · OpenAI',
    detail:
      'InkWell turns your journal entries into a map of your life. You can chat with its persistent memory, explore connections across years of entries and correct what it learns about you.',
    highlights: [
      {
        title: 'A knowledge graph that tracks time',
        text: 'I built a pipeline that extracts people, places, events and relationships from each entry. It resolves different names for the same person and records when facts change, preserving the history behind your current profile.',
      },
      {
        title: 'Chat with your memory',
        text: 'When you ask about someone by name, vector RAG finds relevant journal passages in Firestore while GraphRAG retrieves that person’s history and relationships. I run both searches in parallel and combine the results with your profile.',
      },
      {
        title: 'Teaching InkWell what changed',
        text: 'When a connection is unclear, InkWell checks earlier entries and asks a follow-up question. You can review the proposed correction before it updates the graph and the profile used in future conversations.',
      },
      {
        title: 'Contacts, places, email and scheduling',
        text: 'I built tools to match contacts and location history to your life map, surface Gmail threads waiting for a reply and draft responses. You can also check calendar conflicts and preview changes to events and tasks before approving them.',
      },
      {
        title: 'Three ways to explore your life map',
        text: 'Chapters traces relationships over time. Gravity places people you mention often in closer orbits. Constellations reveals where your social circles overlap.',
      },
      {
        title: 'LLM observability',
        text: 'I built a dashboard that shows which passages and graph connections reached the model, alongside tool calls, latency, token usage and estimated cost for each run.',
      },
    ],
    access: 'Invite only',
  },
]
export const otherProjects: Project[] = [
  {
    slug: 'dashline',
    name: 'Dashline BI Agent',
    tag: 'Natural language analytics',
    stack: 'LangGraph · MCP · Amazon Aurora PostgreSQL · Zoho CRM',
    detail:
      'I deployed a LangGraph agent that turned executives’ questions into dashboards. It wrote SQL across multiple tables using business definitions that reviewers could refine.',
    highlights: [
      {
        title: 'Analytics pipeline',
        text: 'I built ETL pipelines to replicate Zoho CRM records in Amazon Aurora PostgreSQL, giving the agent a relational database to query.',
      },
      {
        title: 'Business definitions',
        text: 'The semantic layer connected the language executives used to the database schema. Reviewers could refine those definitions for future questions.',
      },
    ],
    access: 'Internal tool',
  },
  {
    slug: 'portfolio',
    name: 'Portfolio OS',
    tag: 'macOS & iPhone in the browser',
    stack: 'React · TypeScript · React Router · WebAssembly · Playwright',
    detail:
      'I built a desktop with resizable windows and a working Terminal, plus a touch launcher for phones. Start a chess game on the desktop and switch to phone mode mid-match without losing your position.',
    highlights: [
      {
        title: 'Window management and routing',
        text: 'Each app has its own URL. I keep open apps mounted so you can resize windows, switch apps and navigate back without losing a game or an email draft.',
      },
      {
        title: 'A working shell',
        text: 'The desktop Terminal has a virtual filesystem, pipes, history search and tab completion. Try “cat ~/projects/inkwell.md | grep -i gravity” to search a project from the prompt.',
      },
      {
        title: 'Five games, one arcade',
        text: 'Each game loads on demand. For computer chess, I run Stockfish 19 Lite in a Web Worker so the engine can search for moves without blocking the interface.',
      },
    ],
    source: 'https://github.com/roomfulmoshe/portfolio-site',
  },
  {
    slug: 'vertisite',
    name: 'VertiSite',
    tag: 'Geospatial optimization · Team project',
    stack: 'Python · GeoPandas · D3.js',
    detail:
      'Where should New York City put air taxi stations? Our team modeled travel demand across 5.4 million origin–destination pairs. I optimized the map so planners can compare layouts as they change site spacing and equity priorities.',
    highlights: [
      {
        title: 'Travel demand model',
        text: 'We mapped taxi trips and census commuting flows to the same census tracts, normalized the two datasets and weighted them equally to estimate travel demand.',
      },
      {
        title: 'Site selection',
        text: 'The algorithm picks the highest-scoring eligible tract, then excludes nearby sites. I indexed neighboring tracts by distance so the map can reuse that work each time you adjust the spacing.',
      },
      {
        title: 'Interactive planning',
        text: 'Choose between 2 and 200 sites, adjust the weight given to equity and compare the estimated share of demand each layout captures.',
      },
    ],
    demo: 'https://roomfulmoshe.github.io/VertiSite/visualize_greedy.html',
    source: 'https://github.com/roomfulmoshe/VertiSite',
  },
]
export const projects = [...featuredProjects, ...otherProjects]
export const jobs = [
  {
    company: 'Citibank',
    role: 'GenAI Application Developer',
    dates: 'Aug 2026 – Present',
    details: [
      'Co-developed an autonomous agent with Google ADK and custom MCP tools. It traces financial discrepancies to their root cause and recommends fixes in minutes.',
      'Encoded investigation procedures as decision graphs and built a knowledge base with BM25 search. The agent writes follow-up SQL queries to reconcile records.',
      'Developed a reusable MCP tool that translates natural language into multiple SQL dialects with SQLGlot. It enforces read-only access and resource limits and helps agents correct invalid queries.',
      'Built an evaluation harness that uses an LLM judge to score accuracy and recall, flag regressions and cite evidence from each response.',
      'Gave domain experts a Streamlit workspace to inspect traces, edit the knowledge base and create regression tests. They can compare answer quality, latency and token usage across runs.',
    ],
  },
  {
    company: 'Dashline',
    role: 'Software Developer',
    dates: 'Jun 2025 – Jul 2026',
    details: [
      'Deployed a LangGraph agent that turned executives’ questions into multi-table SQL queries and dashboards. Reviewers refined the business definitions the agent used to write queries.',
      'Built ETL pipelines that replicated Zoho CRM data in Amazon Aurora PostgreSQL for the agent to query.',
      'Automated payroll calculations, invoicing and client onboarding with Zoho Deluge and event-driven workflows.',
    ],
  },
  {
    company: 'Thryve Teams',
    role: 'Technical Operations Engineer',
    dates: 'Nov 2024 – Jun 2025',
    details: [
      'Built a Node.js and Fastify service that synchronized data across systems and reduced manual entry.',
    ],
  },
  {
    company: 'Roomful',
    role: 'Software Development Intern',
    dates: 'Jun 2023 – Oct 2023',
    details: [
      'Built Python APIs with Flask and GPT-4 to generate contextual navigation links from 3D scene data.',
    ],
  },
]
export const education = [
  'Georgia Tech · MS in Computer Science (Machine Learning) · 3.83 GPA · Expected June 2028',
  'Queens College, CUNY · BA in Computer Science · 3.99 GPA · summa cum laude · May 2024',
]
export const awards = [
  'Blackstone LaunchPad winner · $1,600 fintech award',
  'Four-time Presidential Scholar',
  'NYS Academic Scholarship',
]
export const skills = {
  'Generative AI': [
    'Google ADK',
    'OpenAI API',
    'MCP',
    'Tool calling',
    'RAG',
    'GraphRAG',
    'LLM evaluation',
    'LangGraph',
    'LangChain',
    'LangSmith',
  ],
  Languages: ['Python', 'SQL', 'TypeScript', 'JavaScript', 'Java', 'C++', 'HTML & CSS', 'Deluge'],
  'Frameworks & data': [
    'React',
    'Next.js',
    'Node.js',
    'Express',
    'Fastify',
    'FastAPI',
    'Flask',
    'Streamlit',
    'SQLGlot',
    'NetworkX',
    'Tailwind CSS',
    'PyTorch',
    'scikit-learn',
    'pandas',
    'NumPy',
  ],
  'Cloud & databases': [
    'AWS',
    'Amazon Aurora',
    'EC2',
    'GCP',
    'Azure',
    'Firebase',
    'Firestore',
    'OpenShift',
    'Docker',
    'Vercel',
    'Linux',
    'PostgreSQL',
    'MySQL',
    'Redis',
  ],
  'Developer tools': [
    'Git',
    'CI/CD',
    'Postman',
    'Figma',
    'Zoho Suite',
    'Claude Code',
    'Codex',
    'Devin',
    'Copilot',
  ],
  Coursework: [
    'Machine Learning',
    'Natural Language Processing',
    'Machine Learning for Trading',
    'Data and Visual Analytics',
    'Ubiquitous Computing',
    'Introduction to Information Security',
    'Algorithm Design & Analysis',
    'Operating Systems',
    'Artificial Intelligence',
    'Database Systems',
  ],
}
