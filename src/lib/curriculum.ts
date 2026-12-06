export type ConceptCard = {
  definition: string;
  keyPoints: string[];
  analogy: string;
  misconception: string;
  formula?: string;
  code?: string;
};

export type SeedTopic = {
  slug: string;
  name: string;
  description: string;
  concept: ConceptCard;
};

export type SeedSubject = {
  slug: string;
  name: string;
  description: string;
  icon: string;
  accent: string;
  topics: SeedTopic[];
};

export const CURRICULUM: SeedSubject[] = [
  {
    slug: "machine-learning",
    name: "Machine Learning",
    description: "How machines learn patterns from data — from core foundations to deep learning.",
    icon: "BrainCircuit",
    accent: "#7c3aed",
    topics: [
      {
        slug: "introduction-to-machine-learning",
        name: "Introduction to Machine Learning",
        description: "What machine learning is, how models learn from data, and where it is used.",
        concept: {
          definition:
            "Machine learning is a branch of artificial intelligence where systems learn patterns from data instead of following only hand-written rules.",
          keyPoints: [
            "A model is trained on examples and generalizes to new unseen inputs.",
            "The three main paradigms are supervised, unsupervised and reinforcement learning.",
            "Data quality and feature choice matter as much as the model algorithm.",
          ],
          analogy:
            "Teaching a child to recognise dogs by showing many photos, rather than writing a rule for every possible dog.",
          misconception:
            "Machine learning models don't 'understand' meaning the way humans do; they detect statistical patterns in the data they were trained on.",
        },
      },
      {
        slug: "supervised-learning",
        name: "Supervised Learning",
        description: "Learning a mapping from inputs to labelled outputs and minimising prediction error.",
        concept: {
          definition:
            "Supervised learning trains a model on labelled input-output pairs so it can predict the output for new inputs.",
          keyPoints: [
            "Every training example has a target label provided by a teacher or dataset.",
            "Classification predicts discrete labels; regression predicts continuous values.",
            "Training minimises a loss function that measures prediction error.",
          ],
          analogy:
            "Studying with flashcards that show both the question and the answer, until you can answer new questions on your own.",
          misconception:
            "The goal is not to memorise the training labels but to generalise correctly to data the model has never seen.",
          formula: "minimize  1/n · Σ L(f(xᵢ), yᵢ)  over model parameters",
        },
      },
      {
        slug: "classification",
        name: "Classification",
        description: "Predicting discrete class labels, decision boundaries and classification metrics.",
        concept: {
          definition:
            "Classification is a supervised task where a model assigns an input to one of several discrete classes.",
          keyPoints: [
            "The model learns a decision boundary that separates the classes.",
            "Accuracy alone can mislead on imbalanced data; use precision, recall and F1.",
            "Examples include spam detection, disease diagnosis and image recognition.",
          ],
          analogy:
            "Sorting incoming mail into labelled trays — each letter goes into exactly one category.",
          misconception:
            "A classifier outputs probabilities, not certainty; a 51% prediction can still be wrong and often is.",
          formula: "Precision = TP / (TP + FP)    Recall = TP / (TP + FN)",
          code: "from sklearn.linear_model import LogisticRegression\nmodel = LogisticRegression().fit(X_train, y_train)\nlabels = model.predict(X_test)",
        },
      },
      {
        slug: "regression",
        name: "Regression",
        description: "Predicting continuous values such as prices and temperatures.",
        concept: {
          definition:
            "Regression predicts a continuous numeric output by fitting a relationship between input features and a target value.",
          keyPoints: [
            "Linear regression fits a line or hyperplane that minimises squared error.",
            "Mean squared error (MSE) and R² are common evaluation metrics.",
            "Feature scaling matters when features have very different magnitudes.",
          ],
          analogy:
            "Estimating a house price from its area by drawing the best-fit trend line through past sales.",
          misconception:
            "A regression model can predict outside the data range, but those extrapolations are often unreliable.",
          formula: "ŷ = w₀ + w₁x₁ + … + wₙxₙ    MSE = 1/n · Σ (yᵢ − ŷᵢ)²",
        },
      },
      {
        slug: "overfitting-and-underfitting",
        name: "Overfitting and Underfitting",
        description: "Bias-variance trade-off, model complexity and regularisation.",
        concept: {
          definition:
            "Overfitting means fitting noise in the training data so accuracy on new data drops; underfitting means the model is too simple to capture the real pattern.",
          keyPoints: [
            "High model complexity tends to overfit; very low complexity tends to underfit.",
            "Validation data reveals whether a model generalises.",
            "Regularisation, pruned features and more data reduce overfitting.",
          ],
          analogy:
            "Memorising the exact answers to last year's exam (overfitting) versus only skimming the chapter (underfitting) — neither prepares you for new questions.",
          misconception:
            "A high training accuracy is not evidence of a good model; only held-out performance tells you how well it generalises.",
          formula: "Loss = training error + λ · complexity penalty (regularisation)",
        },
      },
      {
        slug: "model-evaluation",
        name: "Model Evaluation",
        description: "Train/validation/test splits, cross-validation, confusion matrices and bias-variance.",
        concept: {
          definition:
            "Model evaluation measures how well a trained model performs on data it was not trained on.",
          keyPoints: [
            "Keep a held-out test set untouched until the final evaluation.",
            "K-fold cross-validation gives a more reliable estimate on small datasets.",
            "Confusion matrices expose false positives and false negatives behind accuracy.",
          ],
          analogy:
            "Practising on old papers, then sitting a fresh mock exam you've never seen to check real readiness.",
          misconception:
            "Tuning hyperparameters on the test set leaks information, making the reported score optimistically biased.",
          formula: "Accuracy = (TP + TN) / (TP + TN + FP + FN)    F1 = 2·PR / (P + R)",
        },
      },
      {
        slug: "neural-networks",
        name: "Neural Networks",
        description: "Layers of weighted neurons, activation functions and backpropagation.",
        concept: {
          definition:
            "A neural network is a stack of layers of weighted sums and non-linear activation functions that learns complex input-output mappings.",
          keyPoints: [
            "Weights are learned by gradient descent through backpropagation.",
            "Non-linear activations (ReLU, sigmoid) let networks model curved relationships.",
            "Networks trade interpretability for flexibility and representation power.",
          ],
          analogy:
            "A team of specialists where each layer passes a refined version of the information to the next.",
          misconception:
            "A neural network is not a literal brain; it is a parameterised function fitted with calculus.",
          formula: "a⁽ˡ⁾ = σ(W⁽ˡ⁾a⁽ˡ⁻¹⁾ + b⁽ˡ⁾)    W ← W − η·∂L/∂W",
          code: "import torch.nn as nn\nmodel = nn.Sequential(nn.Linear(8, 32), nn.ReLU(), nn.Linear(32, 1))",
        },
      },
      {
        slug: "deep-learning",
        name: "Deep Learning",
        description: "Many-layer networks, representation learning and modern deep models.",
        concept: {
          definition:
            "Deep learning uses neural networks with many layers to learn hierarchical representations directly from raw data.",
          keyPoints: [
            "Early layers learn simple features; deeper layers combine them into abstract concepts.",
            "Deep learning typically needs large datasets and GPU acceleration.",
            "Convolutional and transformer architectures dominate vision and language tasks.",
          ],
          analogy:
            "Building understanding in layers: pixels → edges → shapes → objects → meaning.",
          misconception:
            "Deeper is not automatically better; without enough data and regularisation, deeper networks overfit or train poorly.",
          code: "model = nn.Sequential(\n  nn.Conv2d(3, 32, 3, padding=1), nn.ReLU(),\n  nn.Flatten(), nn.Linear(32*32*32, 10)\n)",
        },
      },
    ],
  },
  {
    slug: "dsa",
    name: "Data Structures & Algorithms",
    description: "Reason about efficiency and choose the right data structures for the job.",
    icon: "Binary",
    accent: "#2563eb",
    topics: [
      {
        slug: "complexity-analysis",
        name: "Complexity Analysis (Big-O)",
        description: "Describing how time and space grow with input size.",
        concept: {
          definition:
            "Complexity analysis describes how the time or memory an algorithm uses grows as the input size grows, usually with Big-O notation.",
          keyPoints: [
            "Big-O keeps only the dominant growth term and drops constants.",
            "Consider worst case, average case and best case separately.",
            "O(1) < O(log n) < O(n) < O(n log n) < O(n²) < O(2ⁿ) in growth rate.",
          ],
          analogy:
            "Estimating road-trip duration by traffic growth, not by exact minutes or the car's colour.",
          misconception:
            "Big-O is about growth rate, not exact runtime; a theoretically slower algorithm can win on small inputs.",
          formula: "T(n) = O(f(n)) means T(n) ≤ c·f(n) for large n",
        },
      },
      {
        slug: "arrays-and-strings",
        name: "Arrays and Strings",
        description: "Indexed sequential storage, traversals and two-pointer techniques.",
        concept: {
          definition:
            "An array stores elements in contiguous memory with O(1) indexed access; a string is a sequence of characters stored similarly.",
          keyPoints: [
            "Access by index is O(1); inserting or deleting in the middle is O(n).",
            "Two-pointer and sliding-window patterns solve many linear problems efficiently.",
            "Precomputing prefix sums turns repeated range-sum queries into O(1) lookups.",
          ],
          analogy:
            "A row of numbered lockers: grabbing locker 57 is instant, but inserting a new locker in the middle shifts everything after it.",
          misconception:
            "Appending to an array is amortised O(1), not always O(1); occasional resizing copies all elements.",
          code: "def reverse(s: str) -> str:\n    left, right = 0, len(s) - 1\n    chars = list(s)\n    while left < right:\n        chars[left], chars[right] = chars[right], chars[left]\n        left, right = left + 1, right - 1\n    return ''.join(chars)",
        },
      },
      {
        slug: "linked-lists",
        name: "Linked Lists",
        description: "Node-pointer chains, traversal, insertion and deletion.",
        concept: {
          definition:
            "A linked list stores elements in nodes, each holding a value and a reference to the next node, so elements need not be contiguous.",
          keyPoints: [
            "Insertion and deletion given a node reference is O(1).",
            "Random access is O(n) because you must walk the chain.",
            "Singly, doubly and circular variants trade pointer memory for capabilities.",
          ],
          analogy:
            "A treasure hunt where each clue tells you where the next clue is, instead of listing every location up front.",
          misconception:
            "Linked lists are not always faster than arrays; their poor cache locality often makes traversal slower in practice.",
          code: "class Node:\n    def __init__(self, val, nxt=None):\n        self.val, self.next = val, nxt\n\ndef insert_after(node, val):\n    node.next = Node(val, node.next)",
        },
      },
      {
        slug: "stacks-and-queues",
        name: "Stacks and Queues",
        description: "LIFO and FIFO structures and their applications.",
        concept: {
          definition:
            "A stack removes the most recently added item (LIFO); a queue removes the earliest added item (FIFO).",
          keyPoints: [
            "Push/pop and enqueue/dequeue are O(1) with the right backing structure.",
            "Stacks power function calls, undo history and expression parsing.",
            "Queues power scheduling, BFS traversal and buffering.",
          ],
          analogy:
            "A stack is a pile of plates — you take the top one; a queue is a ticket line — the first in is served first.",
          misconception:
            "A Python list can act as a stack, but using it as a queue with pop(0) is O(n); use collections.deque instead.",
          code: "from collections import deque\nstack = []            # append / pop\nqueue = deque()       # append / popleft",
        },
      },
      {
        slug: "hash-tables",
        name: "Hash Tables",
        description: "Constant-time lookups with hashing and collision handling.",
        concept: {
          definition:
            "A hash table maps keys to values using a hash function, giving average O(1) lookup, insertion and deletion.",
          keyPoints: [
            "A hash function converts a key into an index in a bucket array.",
            "Collisions are handled with chaining or open addressing.",
            "Performance degrades toward O(n) if too many keys collide or the load factor is high.",
          ],
          analogy:
            "A library that places books on shelves by a computed shelf number instead of scanning every shelf.",
          misconception:
            "Hash tables do not preserve key order; iterating a dictionary does not guarantee sorted keys.",
          formula: "load factor α = elements / buckets; resize when α exceeds threshold",
          code: "word_count = {}\nfor word in words:\n    word_count[word] = word_count.get(word, 0) + 1",
        },
      },
      {
        slug: "trees-and-bsts",
        name: "Trees and Binary Search Trees",
        description: "Hierarchical data, binary search trees and traversals.",
        concept: {
          definition:
            "A tree is a hierarchical structure of nodes; a binary search tree keeps left descendants smaller and right descendants larger than each node.",
          keyPoints: [
            "Balanced BSTs give O(log n) search, insert and delete; skewed trees degrade to O(n).",
            "In-order traversal of a BST visits keys in sorted order.",
            "Self-balancing variants include AVL trees and red-black trees.",
          ],
          analogy:
            "A family tree where each decision ('left = smaller, right = larger') prunes half of the remaining possibilities.",
          misconception:
            "Any binary tree is not automatically a search tree; the ordering invariant is what enables fast lookup.",
          code: "def search(node, target):\n    while node:\n        if target == node.val: return True\n        node = node.left if target < node.val else node.right\n    return False",
        },
      },
      {
        slug: "graphs",
        name: "Graphs",
        description: "Vertices, edges, BFS, DFS and shortest paths.",
        concept: {
          definition:
            "A graph models objects (vertices) and relationships between them (edges), which may be directed or weighted.",
          keyPoints: [
            "BFS finds shortest paths in unweighted graphs; DFS explores deeply and detects cycles.",
            "Adjacency lists are memory-efficient for sparse graphs; adjacency matrices suit dense graphs.",
            "Dijkstra computes shortest paths with non-negative edge weights.",
          ],
          analogy:
            "A city map: intersections are vertices, roads are edges, and BFS finds the fewest-road route.",
          misconception:
            "BFS does not find shortest weighted paths; use Dijkstra (or BFS on 0-1 weights with a deque).",
          code: "from collections import deque\ndef bfs(start, adj):\n    seen, q = {start}, deque([start])\n    while q:\n        v = q.popleft()\n        for u in adj[v]:\n            if u not in seen:\n                seen.add(u); q.append(u)\n    return seen",
        },
      },
      {
        slug: "sorting-and-searching",
        name: "Sorting and Searching",
        description: "Comparison sorts, binary search and complexity trade-offs.",
        concept: {
          definition:
            "Sorting arranges elements in order; searching locates an element, and binary search does it in O(log n) on sorted data.",
          keyPoints: [
            "Comparison sorting has an O(n log n) lower bound in the general case.",
            "Binary search requires sorted input and halves the search space each step.",
            "Stability (preserving equal-key order) matters for multi-key sorting.",
          ],
          analogy:
            "Binary search is opening a dictionary in the middle and repeatedly halving toward the word you want.",
          misconception:
            "Binary search is not automatically O(log n) if you skip the sorted precondition — applying it to unsorted data is simply wrong.",
          formula: "Binary search recurrence: T(n) = T(n/2) + O(1) ⇒ O(log n)",
          code: "def binary_search(arr, target):\n    lo, hi = 0, len(arr) - 1\n    while lo <= hi:\n        mid = (lo + hi) // 2\n        if arr[mid] == target: return mid\n        if arr[mid] < target: lo = mid + 1\n        else: hi = mid - 1\n    return -1",
        },
      },
    ],
  },
  {
    slug: "mathematics",
    name: "Mathematics",
    description: "Core mathematical tools for science, engineering and machine learning.",
    icon: "Sigma",
    accent: "#0891b2",
    topics: [
      {
        slug: "linear-algebra",
        name: "Linear Algebra",
        description: "Vectors, matrices, transformations and eigenvalues.",
        concept: {
          definition:
            "Linear algebra studies vectors, matrices and linear transformations — the algebra of scaling, rotating and combining spaces.",
          keyPoints: [
            "Matrices represent linear transformations and compose by multiplication.",
            "Eigenvectors are directions that a transformation only scales, not rotates.",
            "Dot products measure alignment; they underpin projections and similarity.",
          ],
          analogy:
            "A recipe book for transforming space: stretching, rotating and projecting shapes consistently.",
          misconception:
            "Matrix multiplication is not commutative — AB is usually different from BA.",
          formula: "A·v = λ·v defines a non-zero eigenvector v with eigenvalue λ",
        },
      },
      {
        slug: "calculus-limits-derivatives",
        name: "Calculus: Limits and Derivatives",
        description: "Rates of change, limits and differentiation rules.",
        concept: {
          definition:
            "A derivative measures how a function changes as its input changes, defined through the limit of difference quotients.",
          keyPoints: [
            "The derivative is the slope of the tangent line at a point.",
            "Product, quotient and chain rules handle composite expressions.",
            "Derivatives locate maxima and minima where the slope is zero.",
          ],
          analogy:
            "A car's speedometer shows the derivative of position: how fast position changes at this instant.",
          misconception:
            "A derivative at a point is not an average rate over an interval — it is the instantaneous rate.",
          formula: "f′(x) = limₕ→₀ [f(x+h) − f(x)] / h    d/dx xⁿ = n·xⁿ⁻¹",
        },
      },
      {
        slug: "integrals-and-applications",
        name: "Integrals and Applications",
        description: "Accumulation, areas and the fundamental theorem of calculus.",
        concept: {
          definition:
            "An integral accumulates continuous quantities and computes net area under a curve; it is the inverse operation of differentiation.",
          keyPoints: [
            "Definite integrals give accumulated change between two points.",
            "The fundamental theorem links differentiation and integration.",
            "Techniques include substitution, integration by parts and partial fractions.",
          ],
          analogy:
            "Adding up tiny slices of a journey's speed over time to recover the total distance travelled.",
          misconception:
            "An integral is not only 'area'; signed accumulated change can be negative or represent units like joules or probability.",
          formula: "∫ₐᵇ f(x) dx = F(b) − F(a)  where F′ = f",
        },
      },
      {
        slug: "probability",
        name: "Probability",
        description: "Randomness, conditional probability and Bayes' theorem.",
        concept: {
          definition:
            "Probability assigns numerical likelihoods to outcomes, and conditional probability updates beliefs given evidence.",
          keyPoints: [
            "Probabilities lie between 0 and 1; total probability over all outcomes is 1.",
            "Independence means P(A∩B) = P(A)·P(B).",
            "Bayes' theorem converts prior belief and evidence into a posterior probability.",
          ],
          analogy:
            "Updating your guess about whether it will rain as you see clouds gather — evidence shifts the odds.",
          misconception:
            "Mutually exclusive events cannot occur together; independent events can. They are different concepts.",
          formula: "P(A|B) = P(B|A)·P(A) / P(B)",
        },
      },
      {
        slug: "statistics-and-distributions",
        name: "Statistics and Distributions",
        description: "Descriptive statistics, variability and common distributions.",
        concept: {
          definition:
            "Statistics summarises data and models uncertainty using measures of centre, spread and probability distributions.",
          keyPoints: [
            "Mean, median and standard deviation describe centre and spread.",
            "The normal distribution is symmetric and characterised by mean and variance.",
            "Sampling distributions explain uncertainty in estimates.",
          ],
          analogy:
            "A weather report summarising a whole month of temperatures with an average and a typical range.",
          misconception:
            "Correlation does not imply causation; a third variable can drive both.",
          formula: "σ = √( Σ(xᵢ − μ)² / N )    z = (x − μ) / σ",
        },
      },
      {
        slug: "optimization-basics",
        name: "Optimization Basics",
        description: "Finding minima and maxima, gradients and convexity.",
        concept: {
          definition:
            "Optimisation finds the input that minimises or maximises an objective function, often using gradients.",
          keyPoints: [
            "Gradient descent steps opposite the gradient to reduce a loss.",
            "Convex problems have a single global minimum, simplifying optimisation.",
            "Learning rate controls step size and convergence behaviour.",
          ],
          analogy:
            "Hiking downhill in fog by feeling the slope under your feet and stepping in the steepest downward direction.",
          misconception:
            "Gradient descent is not guaranteed to find the global minimum on non-convex functions; it can settle in local minima.",
          formula: "xₜ₊₁ = xₜ − η·∇f(xₜ)",
          code: "x = start\ndef step(x, grad, lr=0.01):\n    return x - lr * grad",
        },
      },
    ],
  },
  {
    slug: "physics",
    name: "Physics",
    description: "Classical mechanics, electricity and waves explained intuitively.",
    icon: "Atom",
    accent: "#d97706",
    topics: [
      {
        slug: "kinematics",
        name: "Kinematics",
        description: "Motion described by position, velocity and acceleration.",
        concept: {
          definition:
            "Kinematics describes motion using position, velocity, acceleration and time without considering the forces that cause it.",
          keyPoints: [
            "Velocity is the rate of change of position; acceleration is the rate of change of velocity.",
            "Uniform acceleration problems use the SUVAT equations.",
            "Graph slopes and areas link position, velocity and acceleration.",
          ],
          analogy:
            "A car's trip recorded by GPS: where it was, how fast it moved and how its speed changed.",
          misconception:
            "Acceleration does not always mean speeding up; slowing down (deceleration) is also acceleration, just opposing velocity.",
          formula: "v = u + at    s = ut + ½at²    v² = u² + 2as",
        },
      },
      {
        slug: "newtons-laws-of-motion",
        name: "Newton's Laws of Motion",
        description: "Inertia, F = ma and action-reaction pairs.",
        concept: {
          definition:
            "Newton's laws relate force and motion: objects keep their state unless a net force acts, F = ma, and forces come in equal-opposite pairs.",
          keyPoints: [
            "The first law defines inertia: zero net force means constant velocity.",
            "The second law quantifies response to net force: F = ma.",
            "The third law says interaction forces are equal in magnitude and opposite in direction.",
          ],
          analogy:
            "Pushing a shopping trolley: the harder you push, the faster it accelerates, and it coasts when you stop pushing.",
          misconception:
            "Action-reaction pairs act on different bodies; they never cancel each other out on a single object.",
          formula: "F_net = m·a    F₁₂ = −F₂₁",
        },
      },
      {
        slug: "work-energy-power",
        name: "Work, Energy and Power",
        description: "Energy transfer, conservation and the work-energy theorem.",
        concept: {
          definition:
            "Work is energy transferred by a force along a displacement; power is the rate of doing work.",
          keyPoints: [
            "Work done by a net force equals the change in kinetic energy.",
            "Mechanical energy is conserved when only conservative forces act.",
            "Power measures energy transferred per unit time.",
          ],
          analogy:
            "Climbing stairs: you do work against gravity, gain potential energy, and faster climbing means more power.",
          misconception:
            "Holding a heavy weight stationary does no work in physics, because there is no displacement — even though it feels tiring.",
          formula: "W = F·d·cosθ    KE = ½mv²    P = W/t",
        },
      },
      {
        slug: "momentum-collisions",
        name: "Momentum and Collisions",
        description: "Conservation of momentum in elastic and inelastic collisions.",
        concept: {
          definition:
            "Momentum is mass times velocity; in a closed system total momentum is conserved during collisions.",
          keyPoints: [
            "Total momentum before a collision equals total momentum after it.",
            "Elastic collisions conserve kinetic energy; inelastic collisions do not.",
            "Impulse equals the change in momentum and depends on force and time.",
          ],
          analogy:
            "Two billiard balls colliding: their total 'motion quantity' is the same before and after, though energy may spread out.",
          misconception:
            "Momentum can be conserved even when kinetic energy is lost to heat or deformation in an inelastic collision.",
          formula: "p = mv    m₁u₁ + m₂u₂ = m₁v₁ + m₂v₂    J = F·Δt = Δp",
        },
      },
      {
        slug: "electric-fields-potential",
        name: "Electric Fields and Potential",
        description: "Coulomb's law, field lines and electric potential energy.",
        concept: {
          definition:
            "Electric charges create fields that exert forces on other charges; electric potential measures potential energy per unit charge.",
          keyPoints: [
            "Coulomb's law gives the force between two point charges.",
            "Electric field lines point away from positive and toward negative charges.",
            "Potential difference (voltage) drives charge flow in circuits.",
          ],
          analogy:
            "Gravity acting on masses is replaced by electric fields acting on charges, pushing them up or down a 'potential hill'.",
          misconception:
            "A zero electric field does not imply zero potential; potential is about energy, not force at a point.",
          formula: "F = k·q₁q₂/r²    E = F/q    V = kq/r",
        },
      },
      {
        slug: "circuits-ohms-law",
        name: "Circuits and Ohm's Law",
        description: "Current, voltage, resistance and series-parallel circuits.",
        concept: {
          definition:
            "Ohm's law relates voltage, current and resistance in a circuit: V = I·R.",
          keyPoints: [
            "Current is charge flow per second; voltage is energy per charge; resistance opposes current.",
            "Series resistances add; parallel resistances combine reciprocally.",
            "Power dissipated by a resistor is P = IV = I²R.",
          ],
          analogy:
            "Water in pipes: voltage is pressure, current is flow rate and resistance is a narrow pipe.",
          misconception:
            "Parallel branches are not additive in resistance; adding a parallel path reduces total resistance.",
          formula: "V = IR    R_series = R₁ + R₂   1/R_parallel = 1/R₁ + 1/R₂",
        },
      },
      {
        slug: "waves-and-sound",
        name: "Waves and Sound",
        description: "Wave properties, frequency, wavelength and resonance.",
        concept: {
          definition:
            "A wave transfers energy through space without transporting matter, characterised by amplitude, frequency, wavelength and speed.",
          keyPoints: [
            "Wave speed equals frequency times wavelength: v = fλ.",
            "Sound is a longitudinal pressure wave travelling through a medium.",
            "Interference and resonance arise from superposition of waves.",
          ],
          analogy:
            "A stadium wave: people stay in place while the pattern of motion travels around the stands.",
          misconception:
            "Changing frequency does not change wave speed in the same medium; wavelength adjusts instead.",
          formula: "v = f·λ    T = 1/f",
        },
      },
    ],
  },
  {
    slug: "web-development",
    name: "Web Development",
    description: "Build modern web applications from markup to APIs and databases.",
    icon: "Code2",
    accent: "#059669",
    topics: [
      {
        slug: "html-and-css",
        name: "HTML and CSS Foundations",
        description: "Semantic structure, layout, the box model and responsive design.",
        concept: {
          definition:
            "HTML gives a web page its semantic structure; CSS controls presentation, layout and responsive behaviour.",
          keyPoints: [
            "Semantic elements (header, nav, main, section) improve accessibility and SEO.",
            "The box model (content, padding, border, margin) governs element sizing.",
            "Flexbox and Grid handle modern responsive layouts.",
          ],
          analogy:
            "HTML is the skeleton of a building; CSS is the interior design and paint.",
          misconception:
            "Using divs for everything is not neutral — semantic HTML conveys meaning to browsers and assistive technology.",
          code: ".card { display: grid; gap: 1rem; padding: 1.5rem; border-radius: 16px; }",
        },
      },
      {
        slug: "javascript-essentials",
        name: "JavaScript Essentials",
        description: "Variables, functions, async programming and the event loop.",
        concept: {
          definition:
            "JavaScript is the scripting language of the web, running in browsers and on servers via Node.js, with asynchronous event-driven behaviour.",
          keyPoints: [
            "let and const provide block-scoped variables; prefer const by default.",
            "Promises and async/await handle asynchronous operations cleanly.",
            "The event loop schedules callbacks after the current call stack empties.",
          ],
          analogy:
            "A restaurant kitchen: the chef (call stack) cooks one dish at a time while the waiter (event loop) queues incoming orders.",
          misconception:
            "JavaScript is single-threaded in execution but can perform non-blocking I/O concurrently through the event loop.",
          code: "async function load() {\n  const res = await fetch('/api/data');\n  return res.json();\n}",
        },
      },
      {
        slug: "react-fundamentals",
        name: "React Fundamentals",
        description: "Components, props, state, hooks and rendering.",
        concept: {
          definition:
            "React is a component-based UI library where components render declaratively from props and state.",
          keyPoints: [
            "State triggers re-renders; props flow one way from parent to child.",
            "Hooks like useState and useEffect manage state and side effects.",
            "Keys help React reconcile lists efficiently.",
          ],
          analogy:
            "LEGO bricks: small reusable components snap together into progressively larger structures.",
          misconception:
            "Mutating state objects directly does not trigger re-renders; you must create new objects or use the setter functions.",
          code: "function Counter() {\n  const [n, setN] = useState(0);\n  return <button onClick={() => setN(n + 1)}>{n}</button>;\n}",
        },
      },
      {
        slug: "apis-and-http",
        name: "APIs and HTTP",
        description: "Requests, responses, REST, status codes and headers.",
        concept: {
          definition:
            "HTTP is the protocol for transferring requests and responses between clients and servers; APIs define how programs exchange data over it.",
          keyPoints: [
            "HTTP methods (GET, POST, PUT, DELETE) express intent.",
            "Status codes communicate outcomes: 2xx success, 4xx client error, 5xx server error.",
            "REST organises APIs around resources and stateless operations.",
          ],
          analogy:
            "A restaurant menu and waiter: you request a dish by name, the kitchen responds with the dish or an explanation of why not.",
          misconception:
            "A 200 status does not guarantee business success; the response body can still carry an error payload.",
          code: "const res = await fetch('/api/assessments', {\n  method: 'POST',\n  headers: { 'Content-Type': 'application/json' },\n  body: JSON.stringify(payload),\n});",
        },
      },
      {
        slug: "databases-and-sql",
        name: "Databases and SQL",
        description: "Tables, relationships, queries and indexes.",
        concept: {
          definition:
            "A relational database stores data in tables with relationships enforced by keys, queried with SQL.",
          keyPoints: [
            "Primary keys identify rows; foreign keys link tables.",
            "SQL SELECT, JOIN, WHERE and GROUP BY compose queries.",
            "Indexes speed up reads at the cost of write overhead and storage.",
          ],
          analogy:
            "A well-organised filing cabinet with cross-referenced index cards rather than a pile of loose papers.",
          misconception:
            "Normalisation is not always the goal; denormalisation can be a deliberate choice for read performance.",
          formula: "SELECT s.name, AVG(t.score) FROM students s JOIN tests t ON t.student_id = s.id GROUP BY s.name;",
        },
      },
      {
        slug: "authentication-basics",
        name: "Authentication Basics",
        description: "Passwords, sessions, tokens and authorization.",
        concept: {
          definition:
            "Authentication verifies who a user is; authorization decides what they are allowed to do.",
          keyPoints: [
            "Passwords must be hashed with a slow, salted algorithm such as bcrypt.",
            "Sessions store server-side state keyed by an HTTP-only cookie.",
            "Authorization checks must run on every protected request, not just in the UI.",
          ],
          analogy:
            "A hotel: your ID proves who you are (authentication); your keycard opens only your room (authorization).",
          misconception:
            "Hiding a button in the frontend is not security; the server must enforce every permission check.",
          code: "if (!session) return unauthorized();\nif (row.userId !== session.userId) return forbidden();",
        },
      },
    ],
  },
];

export const SUBJECT_BY_SLUG = new Map(CURRICULUM.map((s) => [s.slug, s]));

export function findSubject(key: string): SeedSubject | undefined {
  const normalized = key.trim().toLowerCase();
  return (
    SUBJECT_BY_SLUG.get(normalized) ??
    CURRICULUM.find((s) => s.name.toLowerCase() === normalized)
  );
}

export function findTopicByName(name: string): { subject: SeedSubject; topic: SeedTopic } | null {
  const normalized = name.trim().toLowerCase();
  for (const subject of CURRICULUM) {
    for (const topic of subject.topics) {
      if (
        topic.name.toLowerCase() === normalized ||
        topic.slug === normalized ||
        topic.name.toLowerCase().includes(normalized)
      ) {
        return { subject, topic };
      }
    }
  }
  return null;
}

export function conceptsForSubject(subjectName: string): ConceptCard[] {
  const subject = findSubject(subjectName);
  if (subject) return subject.topics.map((t) => t.concept);
  return CURRICULUM.flatMap((s) => s.topics.map((t) => t.concept));
}
