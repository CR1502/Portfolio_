export interface Project {
  num: string;
  name: string;
  sub: string;
  date: string;
  desc: string;
  tags: string[];
  gh?: string;
  metrics?: { value: string; label: string }[];
  note?: string;
  demo?: string;
  model?: string;
  /** Headline result for the project index; falls back to the first metric. */
  result?: string;
  /** What it does and how it did, for the projects that get a screen of their own. */
  line?: string;
  fact?: string;
  /** What to call the demo, when there is more to say than "live demo". */
  demoLabel?: string;
  /** A real screen or figure from the project, shown in its notes. */
  image?: { src: string; width: number; height: number; alt: string };
}

export interface SkillGroup {
  t: string;
  items: string[];
}

export interface ExperienceItem {
  date: string;
  company: string;
  role: string;
  loc: string;
  details: string[];
  /** Larger roles are grouped by system, each led by one figure. */
  work?: { title: string; figure: string; label: string; points: string[] }[];
}

export interface EducationItem {
  deg: string;
  school: string;
  meta: string[];
  gpa: string;
  courses: string;
}

export const projects: Project[] = [
  {
    num: "groundwork",
    name: "Groundwork",
    sub: "Every sentence, checked against its source.",
    date: "Nov – Dec 2026",
    line: "Every sentence in an AI-written clinical note, traced back to its source. The orange one has none.",
    fact: "310 of 400 test notes came back fully correct.",
    demoLabel: "Try the live demo",
    image: { src: "/projects/groundwork.jpg", width: 1200, height: 1062, alt: "The Groundwork app checking a short clinical note: three claims, each marked as supported by the source." },
    desc: "A local, fine-tuned small language model that checks whether an AI-written clinical note is supported by its source. Gemma 4 12B (via Ollama) drafts a note from a synthetic patient history, and a LoRA-fine-tuned Qwen3-1.7B verifier labels each sentence as supported, contradicted, or unsupported. A synthetic data generator produced 4,400 notes from 1,100 patient histories, with patient-disjoint train/test splits. Deployed via FastAPI (local Mac/MLX) and Modal (cloud GPU), with SHA-256 weight checks, rate limiting, and output schema validation. Supports TXT, DOCX, and PDF import.",
    tags: [
      "Python",
      "MLX",
      "LoRA",
      "PyTorch",
      "FastAPI",
      "Modal",
      "Qwen3-1.7B",
      "Ollama",
    ],
    gh: "https://github.com/CR1502/Groundwork",
    demo: "https://cr1502--groundwork.us-east.modal.run/",
    model: "https://huggingface.co/CR1502/Groundwork-Qwen3-1.7B-MLX-LoRA",
    metrics: [
      { value: "310/400", label: "Test notes fully correct" },
      { value: "97.70%", label: "Binary claim F1" },
      { value: "0/400", label: "Out-of-distribution notes" },
    ],
    note: "Synthetic data only, with no claim of clinical validation. The supervised LoRA model got 77.5% of test notes fully correct; claim F1 covers the scorable replies only. It did not generalize: all five configurations scored 0/400 on an out-of-distribution set. A DPO comparison run regressed to 23.75% fully correct because of invalid JSON and schema failures.",
  },
  {
    num: "pipedream",
    name: "PipeDream",
    sub: "A world model that dreams Flappy Bird. Built with Jason Zou.",
    date: "Dec 2026",
    line: "A world model that dreams Flappy Bird. The frames in this wall came out of the network, not the game.",
    fact: "Built with Jason Zou.",
    demoLabel: "Watch it dream",
    desc: "Rebuilds the vision (conv VAE) and memory (MDN-RNN) components of World Models for Flappy Bird, with no controller. The pipeline has 5 stages: data collection, a 1.8M-parameter VAE compressing 64×64 frames 384× into 32-D latents, latent encoding, a 381K-parameter MDN-RNN, and temperature-controlled dream generation. An interactive demo site pairs a clickable model diagram with all 9 dreams playing in sync. Built with Jason Zou for CS 7150 Deep Learning at Northeastern.",
    tags: [
      "Python",
      "PyTorch",
      "NumPy",
      "Gymnasium",
      "HTML/CSS/JavaScript (Canvas)",
      "GitHub Pages",
    ],
    gh: "https://github.com/CR1502/PipeDream",
    demo: "https://cr1502.github.io/PipeDream",
    metrics: [
      { value: "384×", label: "Frame compression" },
      { value: "+90%", label: "Frame-to-frame change at temperature 5" },
      { value: "11/32", label: "Active latent dimensions" },
    ],
    note: "Temperature sweep: 9 temperatures from 0 to 5, 2,700 dreamed frames. Frame-to-frame change rose 22% by temperature 2 and 90% at temperature 5, while pixel variance stayed within 3%, so pixel variance can’t detect when a dream breaks down. Lowering the VAE KL weight from 0.5 to 0.1 raised active latent dimensions from 9 to 11 of 32.",
  },
  {
    num: "lensrag",
    name: "LensRAG",
    sub: "Text finds images. Images find text.",
    date: "Oct – Nov 2026",
    line: "Describe a picture and it finds the picture. Show it a picture and it finds the words.",
    fact: "The right match was in the top 10 for 76% of 100 test searches.",
    desc: "Engineered a multimodal retrieval system indexing 2,000 images and 9,900 captions using CLIP embeddings and a persistent ChromaDB store, enabling text-to-image and image-to-text search. Evaluated retrieval across 100 held-out queries on a fixed Flickr8k subset, achieving 40% recall@1, 64% recall@5, and 76% recall@10. Diagnosed retrieval limitations through visual analysis of 12 failure cases, identifying action, context, and spatial-relationship confusion while distinguishing plausible alternate matches from genuine semantic errors.",
    tags: ["Python", "CLIP", "ChromaDB", "PyTorch"],
    gh: "https://github.com/CR1502/LensRAG",
    metrics: [
      { value: "40%", label: "Recall@1" },
      { value: "64%", label: "Recall@5" },
      { value: "76%", label: "Recall@10" },
    ],
    note: "Fixed Flickr8k subset · 2,000 images and 9,900 captions indexed. Recall measured over 100 held-out queries; 12 failure cases analyzed for action, context, and spatial-relationship confusion.",
  },
  {
    num: "agentforge",
    name: "AgentForge",
    sub: "Multi-agent routing that doesn’t drop the thread.",
    date: "Oct – Nov 2026",
    line: "One router, three specialists, and memory that survives a restart.",
    fact: "22 of 22 test requests went to the right agent.",
    desc: "A stateful multi-agent LLM workflow in LangGraph with an LLM classifier router, three specialist agents, and conditional routing. A SqliteSaver checkpointer persists cross-turn memory across process restarts, while real tool-calling (calculator, unit converter) runs through a ToolNode loop and a RAG step retrieves from a persistent Chroma vector store with local embeddings. Runs fully locally on Ollama with zero API keys and pinned dependencies — one command regenerates every reported metric from live model runs.",
    tags: ["LangGraph", "LangChain", "Chroma", "RAG", "Ollama", "Multi-Agent"],
    gh: "https://github.com/CR1502/AgentForge",
    metrics: [
      { value: "22/22", label: "Routing accuracy" },
      { value: "21/22", label: "Task completion" },
      { value: "0", label: "API keys required" },
    ],
    note: "Controlled routing/correctness test harness — a 22-case held-out set with known expected routes and tool calls, run on a single local model. 100% routing and tool-call accuracy; one genuine retrieval-recall miss reported rather than masked.",
  },
  {
    num: "spectra",
    name: "SpectraDrift",
    sub: "Detecting the shift before it matters.",
    date: "Sep – Oct 2026",
    line: "It learns how a healthy process behaves, then flags the moment the sensors drift. Amber is where the fault begins.",
    fact: "200 of 200 fault runs flagged, at a median of 17 steps.",
    image: { src: "/projects/spectradrift.jpg", width: 1200, height: 927, alt: "SpectraDrift scores over time for a normal run and two fault runs, with the flagged stretch shaded." },
    desc: "A self-supervised drift-detection pipeline for multivariate industrial sensor time-series. Combines a normal-only PCA reconstruction scorer with a rolling Kolmogorov–Smirnov distribution-shift statistic. Packaged with a CLI, 80 unit tests, and checksum-verified dataset provenance for reproducibility.",
    tags: ["Python", "PCA", "Time-series", "Statistical Testing"],
    gh: "https://github.com/CR1502/SpectraDrift",
    metrics: [
      { value: "200/200", label: "Fault runs flagged" },
      { value: "17 steps", label: "Median detection latency" },
      { value: "1.54%", label: "False-positive rate" },
    ],
    note: "Tennessee Eastman Process · all 20 fault types. Runs flagged post-onset; false-positive rate measured on held-out normal data.",
    result: "200/200 fault runs flagged",
  },
  {
    num: "kube",
    name: "KubeServe",
    sub: "Small model. Serious serving.",
    date: "Sep – Oct 2026",
    line: "A small language model on Kubernetes, answering 16 requests at once.",
    fact: "8.4 times the throughput of a plain FastAPI server.",
    image: { src: "/projects/kubeserve.jpg", width: 1200, height: 849, alt: "Benchmark charts comparing vLLM on Kubernetes with a plain FastAPI service as concurrent requests rise from 1 to 16." },
    desc: "Qwen2.5-0.5B-Instruct served through vLLM’s OpenAI-compatible API on a local Kubernetes cluster. CPU-based autoscaling and zero-downtime rolling updates bring deployment discipline to open-source LLM inference.",
    tags: ["Kubernetes", "vLLM", "Qwen2.5", "FastAPI"],
    gh: "https://github.com/CR1502/kubeserve",
    metrics: [
      { value: "8.4×", label: "Higher throughput" },
      { value: "8.2×", label: "Lower p95 latency" },
      { value: "16", label: "Concurrent requests" },
    ],
    note: "CPU-only, single-node benchmark against a plain FastAPI baseline. Results reflect this local setup, not a distributed or GPU deployment.",
    result: "8.4× throughput over plain FastAPI",
  },
  {
    num: "aeo",
    name: "AEO Content Engine",
    sub: "Grounded generation, with a quality gate.",
    date: "Jul – Aug 2026",
    desc: "A 4-step chained LLM generation pipeline grounded in a ChromaDB retrieval corpus with inline citations. An 8-endpoint FastAPI service and Streamlit dashboard support monitoring. An LLM-as-judge scores factuality, coverage, tone, and originality, routing low-scoring content to a review queue before publication. Sentence-transformers and BERTopic cluster seed questions into topics, with coherence tracked in MLflow.",
    tags: ["ChromaDB", "FastAPI", "BERTopic", "MLflow", "Streamlit"],
    metrics: [
      { value: "4 steps", label: "Generation pipeline" },
      { value: "8", label: "API endpoints" },
      { value: "4", label: "Evaluation dimensions" },
    ],
    result: "Scores every draft before publication",
  },
  {
    num: "01",
    name: "AdaptAd",
    sub: "Two-Agent Adversarial Ad Decision System",
    date: "Jan – Apr 2026",
    image: { src: "/projects/adaptad.jpg", width: 1200, height: 750, alt: "The AdaptAd dashboard, with its four decisions: show, swap, delay and suppress." },
    desc: "Pioneered a two-agent adversarial system (User Advocate vs. Advertiser Advocate) that dynamically shows, swaps, delays, or suppresses ads — reframing ad delivery as user-experience optimization rather than click maximization. Designed an 8-gene genetic algorithm evolving decision thresholds across generations using engagement and CTR distributions from MovieLens 25M and Avazu (40M rows). Shipped a FastAPI + React stack with multi-provider LLM fallback (Groq → Gemini → template) for decision explanations.",
    tags: [
      "FastAPI",
      "React",
      "Genetic Algorithm",
      "Groq",
      "Gemini",
      "Multi-Agent",
    ],
    gh: "https://github.com/ArzooMJ/AdaptAd",
    demo: "https://adaptad.onrender.com/",
    result: "Shows, swaps, delays, or suppresses each ad",
  },
  {
    num: "02",
    name: "AI Candidate Recommender",
    sub: "Semantic Resume Matching Engine",
    date: "Aug 2025",
    desc: "End-to-end recruitment system using Sentence-BERT embeddings to match resumes with job descriptions, achieving 89% precision@5 across 100+ test candidates. Multi-format text extraction with 15+ regex patterns processing resumes in 3 seconds. Production-ready Streamlit app with 5-tier classification and FLAN-T5 AI summaries.",
    tags: ["Sentence-BERT", "FLAN-T5", "Streamlit", "NLP", "Classification"],
    gh: "https://github.com/CR1502/CandidateRecommender",
    demo: "https://candidaterecommender.streamlit.app/",
    result: "89% precision@5",
  },
  {
    num: "03",
    name: "NomadAI",
    sub: "Real-Time Travel Discovery Engine",
    date: "Jul – Aug 2025",
    desc: "RAG-powered travel platform processing 2,400+ Reddit discussions with location-specific extraction and sentiment classification across 25 destinations. Orchestrated real-time data pipelines integrating Reddit API, Google Places API, and AWS S3 with intelligent rate limiting.",
    tags: ["RAG", "Reddit API", "Google Places", "AWS S3", "Streamlit"],
    gh: "https://github.com/CR1502/NomadAI",
    demo: "https://nomadai.streamlit.app/",
    result: "2,400+ discussions, 25 destinations",
  },
  {
    num: "04",
    name: "SignSynth",
    sub: "Gesture-Controlled MIDI Instrument",
    date: "Jun – Jul 2025",
    desc: "Real-time gesture-controlled MIDI instrument using OpenCV and MediaPipe, allowing users to play dual instruments with hand movements through a webcam. Gesture-to-chord mapping supporting multiple hand shapes with FluidSynth General MIDI playback.",
    tags: [
      "Python",
      "OpenCV",
      "MediaPipe",
      "FluidSynth",
      "MIDI",
      "Computer Vision",
    ],
    gh: "https://github.com/CR1502/gesture_instrument",
    result: "Two instruments played by hand gesture",
  },
  {
    num: "05",
    name: "MediScan",
    sub: "Hybrid Medical Misinformation Classifier",
    date: "Mar – Apr 2025",
    desc: "Hybrid classification system combining BERT-based contextual embeddings with bagging ensemble methods, resulting in 5.2% improvement in factual claim detection. Flexible NLP pipeline leveraging LLM fine-tuning and LangChain integration with 78.4% test accuracy.",
    tags: ["BERT", "LangChain", "TF-IDF", "Ensemble", "PyTorch"],
    gh: "https://github.com/CR1502/NLP-Project",
    result: "78.4% test accuracy",
  },
  {
    num: "06",
    name: "Chest X-R-AI",
    sub: "Multi-Label Disease Diagnosis",
    date: "Mar – Apr 2025",
    desc: "Multi-label diagnostic system using ResNet-50 and Vision Transformers, classifying 14 thoracic diseases from X-ray images. 38.1% micro-F1 on ChestX-ray14, outperforming baseline CNN by 30.2%. GradCAM visualizations and MLFlow tracking over 500+ epochs.",
    tags: [
      "ResNet-50",
      "Vision Transformers",
      "GradCAM",
      "MLFlow",
      "TensorBoard",
    ],
    gh: "https://github.com/Airport237/Chest-X-R-AI",
    result: "38.1% micro-F1 across 14 diseases",
  },
  {
    num: "07",
    name: "PiGaze",
    sub: "Real-Time Gaze Prediction System",
    date: "Oct – Dec 2024",
    desc: "CNN-based real-time gaze estimation trained on MPIIFaceGaze dataset with sub-0.5s response times, outperforming traditional tracking by 25% in latency. Data augmentation pipelines increasing training diversity by 30% and lowering MAE by 10.4%.",
    tags: ["CNN", "OpenCV", "NumPy", "Pandas", "Real-time"],
    gh: "https://github.com/CR1502/PiGaze",
    result: "Under 0.5s response time",
  },
  {
    num: "08",
    name: "SoundScape",
    sub: "Audio-to-Generative Artwork",
    date: "Apr 2023",
    desc: "System converting 10+ categories of sound input into dynamic, stylized images using custom CNN layers. Real-time audio capture with neural rendering enabling 95% fidelity in waveform-to-visual mapping.",
    tags: ["Python", "OpenCV", "CNN", "Signal Processing"],
    gh: "https://github.com/CR1502/tech-titans",
    result: "10+ kinds of sound turned into images",
  },
  {
    num: "09",
    name: "SmartSprout",
    sub: "ANN-Driven Smart Irrigation",
    date: "Feb 2023",
    desc: "Artificial neural network trained on 2.1GB dataset to forecast irrigation needs with 70% accuracy. Interfaced with physical IoT sensors for real-time crop and weather metrics enabling automated water scheduling.",
    tags: ["TensorFlow", "ANN", "IoT", "Smart Agriculture"],
    gh: "https://github.com/CR1502/Smart-Irrigation",
    result: "70% forecast accuracy",
  },
];

export const skills: SkillGroup[] = [
  {
    t: "Programming",
    items: ["Python", "C++", "Java", "SQL", "Git", "TypeScript"],
  },
  {
    t: "Machine Learning",
    items: ["Scikit-learn", "TensorFlow", "PyTorch", "Keras", "HuggingFace", "MLX"],
  },
  {
    t: "Deep Learning",
    items: [
      "CNNs",
      "Vision Transformers",
      "CLIP",
      "Sequence Models",
      "Generative Models",
      "LLMs",
      "LoRA",
    ],
  },
  {
    t: "NLP",
    items: ["BERT", "SBERT", "TF-IDF", "NER", "Text Classification"],
  },
  {
    t: "AI Systems",
    items: [
      "Prompting",
      "RAG",
      "Multimodal Retrieval",
      "AI Agents",
      "Multi-Agent Orchestration",
      "Memory Design",
      "LangGraph",
      "LangChain",
      "ChromaDB",
    ],
  },
  {
    t: "Deployment",
    items: [
      "MLflow",
      "Databricks",
      "Kubernetes",
      "vLLM",
      "Ollama",
      "Modal",
      "FastAPI",
      "Docker",
      "Jenkins",
      "Azure DevOps",
      "Bitbucket",
      "CI/CD",
    ],
  },
  {
    t: "Data Science",
    items: ["NumPy", "Pandas", "Matplotlib", "Seaborn", "Feature Engineering"],
  },
];

export const experience: ExperienceItem[] = [
  {
    date: "Jan 2026 – Aug 2026",
    company: "Staples",
    role: "AI Engineer Co-op",
    loc: "Framingham, MA",
    details: [],
    work: [
      {
        title: "Document-extraction agents",
        figure: "5 agents",
        label: "covering 14 business action types",
        points: [
          "Architected a 5-agent document-extraction system on Databricks Model Serving where an LLM supervisor classifies intent and routes cases to specialized agents run concurrently with asyncio, supporting 14 business action types across five domains.",
          "Engineered deterministic Pydantic validation over LLM output with bulk-request detection, enforcing mandatory fields and controlled values to return a stable, schema-validated JSON contract; shipped through Azure DevOps CI/CD across isolated dev, QA, and prod Unity Catalog environments.",
        ],
      },
      {
        title: "Customer-service assistant",
        figure: "9 scorers",
        label: "testing citations, refusals, and latency",
        points: [
          "Built a constrained RAG assistant for customer-service reps on Databricks Apps, grounding answers in approved knowledge articles through hybrid lexical and vector retrieval over Azure AI Search with Azure OpenAI embeddings and a GPT-4o-mini endpoint.",
          "Implemented a deterministic guardrail and answer-normalization layer with server-side entitlement filtering across 30 article groups, plus a 9-scorer offline evaluation framework measuring citation accuracy, refusal, and latency over a labeled dataset.",
        ],
      },
      {
        title: "Multi-format extraction",
        figure: "90% accuracy",
        label: "at 0.05s average latency",
        points: [
          "Designed a multi-engine document-extraction service normalizing Docling, Kreuzberg, and a Gemma 3 12B vision model into one validated schema, achieving 90% extraction accuracy at 0.05s average latency across 15+ file formats via a quality-gated fallback chain.",
        ],
      },
      {
        title: "Production fixes",
        figure: "~188K to ~1.7K",
        label: "tokens per turn",
        points: [
          "Built and maintained a production RAG knowledge assistant over 8,000+ internal articles, then fixed a context-window bug that cut token usage per turn from about 188K to about 1.7K.",
          "Root-caused a dev/QA library mismatch, fixed null trace attribution affecting about 42% of MLflow traces, and resolved a deploy cap with an asynchronous polling fix.",
        ],
      },
    ],
  },
  {
    date: "Sep 2026 – Dec 2026",
    company: "Northeastern University",
    role: "Graduate Teaching Assistant — CS6120: Natural Language Processing",
    loc: "Boston, MA",
    details: [
      "Returning teaching assistant for the graduate Natural Language Processing course in the Fall 2026 semester.",
    ],
  },
  {
    date: "Sep 2025 – Dec 2025",
    company: "Northeastern University",
    role: "Graduate Teaching Assistant — CS5100: Foundations of AI",
    loc: "Boston, MA",
    details: [
      "Supported instruction for graduate-level Foundations of AI course, assisting students with core concepts in search algorithms, probabilistic reasoning, and decision-making frameworks.",
    ],
  },
  {
    date: "May 2025 – Aug 2025",
    company: "Northeastern University",
    role: "Graduate Teaching Assistant — CS6120: Natural Language Processing",
    loc: "Boston, MA",
    details: [
      "Facilitated graduate-level NLP course covering word embeddings, text classification, language modeling, and syntactic parsing.",
      "Led lab sessions and tutorials on PyTorch, NLTK, spaCy, and LLM frameworks, guiding students in applying theoretical concepts to practical implementations.",
      "Held weekly office hours providing personalized support on advanced topics and helping students implement ML models for various NLP tasks.",
    ],
  },
  {
    date: "Jun 2023 – Dec 2023",
    company: "DeepRoot Minds Technologies",
    role: "Machine Learning Intern",
    loc: "Remote",
    details: [
      "Engineered CNN-based diagnostic models on 3,000+ clinical images, improving classification accuracy by 12%.",
      "Formulated a generative data augmentation workflow increasing dataset diversity and generalization by 10%.",
      "Refined model training pipelines with MLFlow, reducing iteration cycles by 40+ hours monthly.",
      "Collaborated with clinical teams for compliance alignment, decreasing review delays by 15%.",
    ],
  },
];

export const education: EducationItem[] = [
  {
    deg: "MS in Artificial Intelligence",
    school: "Northeastern University — Khoury College",
    meta: ["Sep 2024 – Dec 2026", "Boston, MA"],
    gpa: "3.833/4.0",
    courses:
      "AI Capstone, Linear Algebra & Probability, Applied Programming for AI, Machine Learning, NLP, Algorithms, Foundations of AI",
  },
  {
    deg: "B.Tech in CS — AI & ML",
    school: "VIT Bhopal University",
    meta: ["Jul 2020 – May 2024", "Bhopal, India"],
    gpa: "3.52/4.0",
    courses:
      "Data Structures, DBMS, Discrete Mathematics, Foundations of Machine Learning",
  },
];

export const tickerItems: string[] = [
  "epoch 147/200",
  "loss: 0.0234 ↓",
  "acc: 96.1%",
  "BERT-base",
  "batch: 128",
  "lr: 3e-4",
  "F1: 0.934",
  "A100 80GB",
  "CONVERGING",
  "params: 110M",
];

export const tokenPool: string[] = [
  "attention",
  "query",
  "key",
  "value",
  "embedding",
  "softmax",
  "transformer",
  "token",
  "logits",
  "MLP",
  "LayerNorm",
  "residual",
  "position",
  "mask",
  "context",
  "decode",
  "encode",
  "hidden",
  "gradient",
  "loss",
  "RLHF",
  "prompt",
  "agent",
  "memory",
  "vector",
  "retrieval",
  "generate",
  "inference",
  "finetune",
  "weights",
  "multi-head",
  "cross-attn",
  "self-attn",
  "KV-cache",
  "top-p",
  "tokenize",
  "beam",
  "SwiGLU",
  "RoPE",
];

export const dataStreamItems: string[] = [
  "Q·K^T/√d",
  "attn:32",
  "ctx:128k",
  "top_p:.95",
  "tok/s:847",
  "KV-cache",
  "RoPE(θ)",
  "SwiGLU",
  "RLHF",
  "dim:4096",
  "beam:4",
  "loss:.023",
  "epoch:147",
  "F1:.934",
  "acc:96.1",
  "lr:3e-4",
  "batch:128",
  "SBERT",
  "RAG",
  "agent",
];
