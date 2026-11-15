"""Demo catalog used by the `seed_*` management commands.

Each lesson is `(title, minutes, [key points])`; lesson bodies and transcripts
are generated from the key points so AI summaries/quizzes have real text.
"""

SAMPLE_VIDEO = "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4"

INSTRUCTORS = [
    {
        "email": "instructor@learnai.dev",
        "display_name": "Jordan Lee",
        "headline": "Applied AI engineer and educator",
        "bio": "Jordan has shipped LLM features at three startups and now teaches "
        "teams how to move from prototype to production.",
    },
    {
        "email": "priya@learnai.dev",
        "display_name": "Dr. Priya Shah",
        "headline": "Machine learning researcher",
        "bio": "Priya spent a decade in applied research and builds courses that "
        "connect theory to day-to-day modelling decisions.",
    },
]

LEARNERS = [
    {"email": "taylor@learnai.dev", "display_name": "Taylor Kim"},
    {"email": "jamie@learnai.dev", "display_name": "Jamie Lopez"},
    {"email": "marcus@learnai.dev", "display_name": "Marcus Tran"},
]

COURSES = [
    {
        "slug": "generative-ai-bootcamp",
        "title": "Generative AI Bootcamp",
        "instructor": "instructor@learnai.dev",
        "description": "Hands-on labs covering transformers, prompting, evaluation, "
        "and safe deployment patterns.",
        "category": "AI Engineering",
        "level": "Intermediate",
        "price": 89,
        "thumbnail": "https://images.unsplash.com/photo-1677442136019-21780ecad995?w=800&h=450&fit=crop",
        "outcomes": [
            "Explain how attention lets transformers model long-range context.",
            "Write prompts that are specific, testable, and robust to edge cases.",
            "Build an evaluation set and track quality before and after changes.",
            "Ship LLM features with logging, guardrails, and a rollback plan.",
        ],
        "lessons": [
            ("How large language models work", 12, [
                "A language model predicts the next token given everything before it.",
                "Tokens are sub-word pieces; context windows limit how many a model can read.",
                "Pre-training learns general language patterns; fine-tuning and prompting specialise them.",
            ]),
            ("Attention and the transformer", 18, [
                "Self-attention compares every position in a sequence with every other position.",
                "Queries, keys, and values are learned projections; scores are scaled dot products.",
                "Multi-head attention runs several attention patterns in parallel subspaces.",
                "Residual connections and layer normalisation keep deep stacks trainable.",
            ]),
            ("Prompt design fundamentals", 15, [
                "State the task, the audience, and the output format explicitly.",
                "Few-shot examples anchor behaviour better than long instructions alone.",
                "Ask for structured output when another program will read the answer.",
            ]),
            ("Retrieval-augmented generation", 20, [
                "RAG grounds answers in documents fetched at question time.",
                "Chunking strategy and embedding quality drive retrieval recall.",
                "Always cite retrieved passages so answers can be verified.",
            ]),
            ("Evaluating LLM systems", 16, [
                "Start with a small hand-labelled test set that reflects real usage.",
                "Combine automatic checks with periodic human review.",
                "Track regressions: rerun the same evaluation after every prompt or model change.",
            ]),
            ("Shipping safely", 14, [
                "Log prompts and responses with privacy in mind so failures can be diagnosed.",
                "Add input and output guardrails for the failure modes you have actually seen.",
                "Roll out gradually and keep a fast path to roll back.",
            ]),
        ],
        "quiz": {
            "title": "Foundations checkpoint",
            "time_limit": 600,
            "questions": [
                ("What is the primary purpose of scaled dot-product attention?", [
                    "To compress embeddings into fewer dimensions",
                    "To weigh how much each position should attend to every other position",
                    "To normalise gradients during backpropagation",
                    "To replace the tokenizer",
                ], 1, "Attention scores relate queries to keys so each position can focus on relevant context."),
                ("Why include few-shot examples in a prompt?", [
                    "They make the prompt longer, which always improves accuracy",
                    "They anchor the model's behaviour with concrete demonstrations",
                    "They disable the model's safety filters",
                    "They reduce the number of output tokens",
                ], 1, "A handful of representative examples shows the model exactly what a good answer looks like."),
                ("What does retrieval-augmented generation add to a plain LLM call?", [
                    "A larger context window",
                    "Faster token generation",
                    "Relevant documents fetched at question time to ground the answer",
                    "Automatic fine-tuning on every request",
                ], 2, "RAG retrieves passages and supplies them as context so answers are grounded and citable."),
                ("When should you rerun your evaluation set?", [
                    "Only before the first launch",
                    "After every prompt or model change",
                    "Once a year",
                    "Never, if users are not complaining",
                ], 1, "Rerunning the same evaluation after each change is how regressions are caught early."),
            ],
        },
    },
    {
        "slug": "ml-foundations",
        "title": "Machine Learning Foundations",
        "instructor": "priya@learnai.dev",
        "description": "Linear models, trees, clustering, and practical validation "
        "workflows with Python.",
        "category": "Data Science",
        "level": "Beginner",
        "price": 0,
        "thumbnail": "https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=800&h=450&fit=crop",
        "outcomes": [
            "Frame a business question as a supervised or unsupervised learning problem.",
            "Train and interpret linear models and decision trees.",
            "Validate models honestly with train, validation, and test splits.",
            "Recognise overfitting and know the standard remedies.",
        ],
        "lessons": [
            ("What machine learning is (and is not)", 10, [
                "Machine learning finds patterns in data instead of following hand-written rules.",
                "Supervised learning needs labelled examples; unsupervised learning does not.",
                "A model is only as good as the data and the question behind it.",
            ]),
            ("Linear and logistic regression", 16, [
                "Linear regression fits a weighted sum of features to a numeric target.",
                "Logistic regression squashes that sum into a probability for classification.",
                "Coefficients show direction and strength of each feature's effect.",
            ]),
            ("Decision trees and ensembles", 18, [
                "Trees split data on the feature that best separates the target.",
                "Random forests average many trees trained on random subsets to reduce variance.",
                "Gradient boosting adds trees that correct the errors of earlier ones.",
            ]),
            ("Validation and overfitting", 14, [
                "Overfitting means memorising training data instead of learning general patterns.",
                "Hold out a test set and never tune on it.",
                "Cross-validation gives a more stable estimate when data is limited.",
            ]),
            ("Clustering and dimensionality reduction", 15, [
                "K-means groups points around centroids; you must choose k.",
                "PCA projects data onto the directions of greatest variance.",
                "Unsupervised results need domain judgement because there is no ground truth.",
            ]),
        ],
        "quiz": {
            "title": "Quick knowledge check",
            "time_limit": 300,
            "questions": [
                ("Which statement best describes overfitting?", [
                    "The model is too simple to capture the pattern",
                    "The model memorises training data and generalises poorly",
                    "The model trains too quickly",
                    "The dataset has too many rows",
                ], 1, "An overfit model scores well on training data but poorly on unseen data."),
                ("What is the test set for?", [
                    "Tuning hyperparameters",
                    "Choosing features",
                    "A final, untouched estimate of real-world performance",
                    "Increasing the amount of training data",
                ], 2, "Tuning on the test set leaks information and makes the estimate optimistic."),
                ("How does a random forest reduce variance?", [
                    "By using a single very deep tree",
                    "By averaging many trees trained on random subsets",
                    "By removing all categorical features",
                    "By lowering the learning rate",
                ], 1, "Averaging decorrelated trees smooths out the errors of any individual tree."),
            ],
        },
    },
    {
        "slug": "nlp-for-products",
        "title": "NLP for Product Teams",
        "instructor": "instructor@learnai.dev",
        "description": "Ship search, summarization, and classification features with "
        "measurable quality.",
        "category": "NLP",
        "level": "Advanced",
        "price": 64,
        "thumbnail": "https://images.unsplash.com/photo-1535378917042-10a22c95931a?w=800&h=450&fit=crop",
        "outcomes": [
            "Choose between keyword, semantic, and hybrid search for a use case.",
            "Define quality metrics for summarization and classification features.",
            "Run an A/B test that isolates the effect of a language feature.",
        ],
        "lessons": [
            ("Text as data", 12, [
                "Tokenisation, normalisation, and embeddings turn text into numbers.",
                "Embeddings place similar meanings close together in vector space.",
                "Garbage in, garbage out applies doubly to user-generated text.",
            ]),
            ("Search that understands meaning", 18, [
                "Keyword search is precise on exact terms; semantic search handles paraphrase.",
                "Hybrid search combines both and is a strong default.",
                "Measure ranking quality with NDCG or recall at k on real queries.",
            ]),
            ("Summarization features", 15, [
                "Decide whether users need extractive highlights or abstractive rewrites.",
                "Faithfulness matters more than fluency: summaries must not invent facts.",
                "Let users jump from a summary sentence to its source.",
            ]),
            ("Classification at scale", 14, [
                "Start with a clear label taxonomy and written guidelines.",
                "Precision and recall trade off; pick the threshold from product cost of errors.",
                "Monitor label drift as user language changes.",
            ]),
        ],
        "quiz": None,
    },
    {
        "slug": "computer-vision-essentials",
        "title": "Computer Vision Essentials",
        "instructor": "priya@learnai.dev",
        "description": "Detection, segmentation, and deployment considerations for "
        "edge and cloud.",
        "category": "Vision",
        "level": "Intermediate",
        "price": 49,
        "thumbnail": "https://images.unsplash.com/photo-1555255707-c07966088b48?w=800&h=450&fit=crop",
        "outcomes": [
            "Explain how convolutional networks build up visual features.",
            "Pick the right task framing: classification, detection, or segmentation.",
            "Plan for latency and memory limits on edge devices.",
        ],
        "lessons": [
            ("Images as tensors", 11, [
                "An image is a grid of pixel values with height, width, and channels.",
                "Augmentation such as flips and crops makes models robust to variation.",
                "Normalising inputs speeds up and stabilises training.",
            ]),
            ("Convolutional networks", 17, [
                "Convolutions slide small filters to detect local patterns.",
                "Early layers learn edges; deeper layers learn object parts.",
                "Pooling and strides trade spatial detail for wider context.",
            ]),
            ("Detection and segmentation", 19, [
                "Detection predicts boxes and classes; segmentation labels every pixel.",
                "Intersection-over-union measures how well predictions overlap ground truth.",
                "Annotation quality usually limits accuracy more than architecture.",
            ]),
            ("Deploying to edge and cloud", 13, [
                "Quantisation and pruning shrink models for constrained devices.",
                "Batching improves cloud throughput at the cost of latency.",
                "Monitor real-world inputs: lighting and cameras differ from training data.",
            ]),
        ],
        "quiz": None,
    },
    {
        "slug": "responsible-ai",
        "title": "Responsible AI for Leaders",
        "instructor": "instructor@learnai.dev",
        "description": "Governance, bias testing, documentation, and stakeholder "
        "communication frameworks.",
        "category": "Leadership",
        "level": "Beginner",
        "price": 0,
        "thumbnail": "https://images.unsplash.com/photo-1504384308090-c54be3855838?w=800&h=450&fit=crop",
        "outcomes": [
            "Identify where an AI system can cause harm before it ships.",
            "Set up lightweight governance that teams will actually follow.",
            "Communicate model limitations clearly to non-technical stakeholders.",
        ],
        "lessons": [
            ("Why responsible AI is a leadership topic", 9, [
                "AI risk is product risk: it affects customers, brand, and compliance.",
                "Accountability must sit with a named owner, not with 'the model'.",
                "Small review rituals beat large policies nobody reads.",
            ]),
            ("Bias and fairness testing", 14, [
                "Compare error rates across user groups, not just overall accuracy.",
                "Bias often enters through data collection and labelling.",
                "Document known gaps and the plan to close them.",
            ]),
            ("Documentation and communication", 12, [
                "Model cards describe intended use, limits, and evaluation results.",
                "Tell users when they are interacting with an AI system.",
                "Plan the incident response before the first incident.",
            ]),
        ],
        "quiz": None,
    },
    {
        "slug": "deep-learning-fast",
        "title": "Deep Learning Fast Track",
        "instructor": "priya@learnai.dev",
        "description": "CNNs, RNNs, attention, and optimization tricks used in modern "
        "research codebases.",
        "category": "Deep Learning",
        "level": "Advanced",
        "price": 99,
        "thumbnail": "https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&h=450&fit=crop",
        "outcomes": [
            "Derive backpropagation for a small network and debug gradient issues.",
            "Choose optimisers, learning-rate schedules, and regularisers deliberately.",
            "Read and reproduce results from a modern research codebase.",
        ],
        "lessons": [
            ("Neural networks from first principles", 16, [
                "A neuron computes a weighted sum followed by a non-linear activation.",
                "Stacking layers lets networks approximate complex functions.",
                "The loss function defines what 'good' means for the task.",
            ]),
            ("Backpropagation and gradients", 20, [
                "Backpropagation applies the chain rule layer by layer.",
                "Vanishing and exploding gradients stall deep networks.",
                "Residual connections and normalisation keep gradients healthy.",
            ]),
            ("Optimisation in practice", 18, [
                "Adam adapts step sizes per parameter and is a robust default.",
                "Warm-up and cosine decay are common learning-rate schedules.",
                "Weight decay and dropout reduce overfitting.",
            ]),
            ("Sequence models and attention", 19, [
                "RNNs process sequences step by step and struggle with long dependencies.",
                "Attention gives direct access to every earlier position.",
                "Transformers replace recurrence with stacked self-attention.",
            ]),
            ("Reading research code", 15, [
                "Start from the training loop and the config, not the model file.",
                "Reproduce a small result before changing anything.",
                "Seeds, data order, and library versions all affect reproducibility.",
            ]),
        ],
        "quiz": None,
    },
]

REVIEWS = [
    # (course slug, learner email, rating, title, body)
    ("generative-ai-bootcamp", "taylor@learnai.dev", 5, "Exactly what our team needed",
     "Clear pacing, strong labs, and the evaluation lesson changed how we ship."),
    ("generative-ai-bootcamp", "jamie@learnai.dev", 5, "Challenging in the right way",
     "Grounded in real workflows. The RAG lesson alone was worth it."),
    ("generative-ai-bootcamp", "marcus@learnai.dev", 4, "Great content",
     "Core material is excellent. I would love an advanced deployment module."),
    ("ml-foundations", "taylor@learnai.dev", 5, "Best intro I have taken",
     "Finally understood validation properly."),
    ("ml-foundations", "marcus@learnai.dev", 4, "Solid foundations",
     "Good balance of intuition and practice."),
    ("responsible-ai", "jamie@learnai.dev", 5, "Practical for managers",
     "Short, actionable, and easy to share with my leadership team."),
    ("deep-learning-fast", "marcus@learnai.dev", 5, "Dense but rewarding",
     "The backpropagation lesson is the clearest explanation I have seen."),
    ("nlp-for-products", "taylor@learnai.dev", 4, "Useful product framing",
     "Helped us pick metrics for our search rewrite."),
    ("computer-vision-essentials", "jamie@learnai.dev", 4, "Good overview",
     "The edge deployment lesson was the highlight."),
]


def lesson_content(title: str, points: list[str]) -> str:
    bullets = "\n".join(f"- {point}" for point in points)
    return (
        f"# {title}\n\n"
        f"This lesson covers the core ideas behind {title.lower()}.\n\n"
        f"## Key ideas\n\n{bullets}\n\n"
        "## Try it yourself\n\n"
        "Write down one example from your own work where each idea applies, "
        "then discuss it with your cohort in the lesson thread."
    )


def lesson_transcript(title: str, points: list[str]) -> str:
    lines = [f"[00:00] Welcome back. In this lesson we look at {title.lower()}."]
    for index, point in enumerate(points, start=1):
        lines.append(f"[{index:02d}:00] {point}")
    lines.append(
        f"[{len(points) + 1:02d}:00] That wraps up the lesson. "
        "Mark it complete to unlock the next one."
    )
    return "\n\n".join(lines)
