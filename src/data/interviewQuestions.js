// Skill-indexed interview question bank + generator producing EXACTLY 15 MCQs
// tailored to a user's Missing Skills and Target Role.

function q(skill, question, options, correctIndex, explanation) {
  return { skill, question, options, correctIndex, explanation };
}

const QUESTION_BANK = {
  "REST APIs": [
    q("REST APIs", "Which HTTP method is idempotent and typically used to replace an entire resource?", ["POST", "PUT", "PATCH", "CONNECT"], 1, "PUT replaces the resource completely and repeating the same request produces the same state, making it idempotent."),
    q("REST APIs", "Which HTTP status code indicates that a new resource was successfully created?", ["200 OK", "201 Created", "204 No Content", "304 Not Modified"], 1, "201 Created confirms the request succeeded and resulted in one or more new resources."),
    q("REST APIs", "What does the HTTP 429 status code signify?", ["Unauthorized access", "Resource not found", "Too Many Requests (rate limit exceeded)", "Internal Server Error"], 2, "429 is returned when a client sends too many requests within a given time window."),
    q("REST APIs", "In REST design, which status code is best when a client lacks valid authentication credentials?", ["400 Bad Request", "401 Unauthorized", "403 Forbidden", "409 Conflict"], 1, "401 indicates missing or invalid authentication; 403 indicates authenticated but lacking permission."),
    q("REST APIs", "Which principle ensures a REST server does not store client session state between requests?", ["Caching", "Layered System", "Statelessness", "HATEOAS"], 2, "Statelessness requires each request to contain all information needed to understand and process it."),
    q("REST APIs", "When updating only a user's email field, which HTTP method is most semantically accurate?", ["PATCH", "DELETE", "GET", "HEAD"], 0, "PATCH applies partial modifications to a resource without sending the entire object."),
    q("REST APIs", "What is the purpose of pagination (e.g., cursor or limit/offset) on collection endpoints?", ["Encrypt responses", "Avoid returning excessively large payloads", "Disable caching", "Bypass authentication"], 1, "Pagination limits payload size, lowers memory usage, and improves response latency."),
    q("REST APIs", "Which HTTP header allows clients to cache responses safely using a validator token?", ["ETag", "Host", "Origin", "User-Agent"], 0, "An ETag uniquely identifies a resource version so clients can make conditional requests with If-None-Match."),
    q("REST APIs", "Why should API endpoints use plural nouns like /users/42/orders instead of /getUserOrders?", ["To reduce DNS lookups", "To model resources cleanly and let HTTP verbs express actions", "To allow POST caching", "To avoid JSON parsing"], 1, "REST treats URLs as resources and uses HTTP methods (GET, POST, PUT, DELETE) for actions."),
  ],
  Testing: [
    q("Testing", "What is the main goal of a unit test?", ["Verify an entire production deployment", "Verify a single isolated function or component behaves correctly", "Benchmark network throughput", "Replace manual UX design"], 1, "Unit tests validate small, isolated units of code quickly and deterministically."),
    q("Testing", "Which type of test verifies that multiple modules work together correctly (e.g., API route + database)?", ["Smoke test", "Integration test", "Static lint check", "Snapshot test"], 1, "Integration tests ensure boundaries between components, services, or databases behave properly."),
    q("Testing", "In the Test Pyramid, which layer should have the largest number of tests?", ["End-to-End (E2E) tests", "Integration tests", "Unit tests", "Manual regression tests"], 2, "Unit tests are fast, cheap, and reliable, so they form the widest base of the Test Pyramid."),
    q("Testing", "Why are mocks or stubs used in unit testing?", ["To skip assertions", "To isolate the code under test from external dependencies like APIs or databases", "To compile TypeScript faster", "To deploy test databases"], 1, "Test doubles simulate external dependencies so tests stay fast and predictable."),
    q("Testing", "What does Test-Driven Development (TDD) cycle stand for?", ["Code -> Deploy -> Monitor", "Red -> Green -> Refactor", "Build -> Ship -> Patch", "Mock -> Assert -> Delete"], 1, "Write a failing test (Red), implement minimal code to pass (Green), then clean up (Refactor)."),
    q("Testing", "What is a flaky test?", ["A test that tests floating-point math", "A test that passes and fails intermittently without code changes", "A test with 100% coverage", "A skipped benchmark"], 1, "Flaky tests often result from timing issues, shared state, or non-deterministic external calls."),
    q("Testing", "Which metric measures the percentage of source lines executed during a test run?", ["Latency", "Code coverage", "Cyclomatic complexity", "Throughput"], 1, "Code coverage helps spot untested branches, though high coverage alone does not guarantee bug-free logic."),
    q("Testing", "In React Testing Library, which query approach mirrors real user behavior best?", ["Selecting internal component state", "Querying by accessible role, label, or visible text", "Using deep CSS nth-child selectors", "Mocking React hooks"], 1, "Accessible queries ensure tests verify how users actually perceive and interact with the UI."),
    q("Testing", "What does regression testing aim to catch?", ["New features missing documentation", "Previously working functionality broken by recent changes", "Slow Wi-Fi on developer laptops", "Syntax highlighting glitches"], 1, "Regression tests ensure new code changes do not accidentally break existing behavior."),
  ],
  "Cloud & Deployment": [
    q("Cloud & Deployment", "What is the primary advantage of containerizing an app with Docker before deployment?", ["Eliminates all bugs automatically", "Ensures consistent runtime environments across dev, staging, and production", "Removes the need for version control", "Increases local RAM capacity"], 1, "Containers package code and dependencies together so apps run consistently everywhere."),
    q("Cloud & Deployment", "In a CI/CD pipeline, what does Continuous Integration (CI) mainly automate?", ["Buying domain names", "Building and running automated tests whenever code is pushed or merged", "Writing product specs", "Managing payroll"], 1, "CI detects integration bugs early by automatically building and testing every commit or PR."),
    q("Cloud & Deployment", "What is Blue-Green deployment?", ["Running two identical production environments and switching traffic to reduce downtime", "Using blue and green UI buttons", "Splitting code into frontend and backend repos", "Compressing images during builds"], 0, "Blue-Green allows instant cutover and fast rollback if the new version has issues."),
    q("Cloud & Deployment", "Why should API keys and database passwords NEVER be committed to Git?", ["They slow down Git clones", "Anyone with repo access or history can steal and abuse those secrets", "JSON files reject secrets", "Browsers strip them anyway"], 1, "Secrets belong in environment variables or a dedicated secrets manager, not source control."),
    q("Cloud & Deployment", "What does horizontal scaling mean in cloud hosting?", ["Buying a larger CPU for one server", "Adding more server instances behind a load balancer", "Deleting unused database indexes", "Lowering image resolution"], 1, "Horizontal scaling adds nodes to distribute traffic and improve fault tolerance."),
    q("Cloud & Deployment", "What is the role of a reverse proxy / load balancer in production?", ["Compile React JSX", "Distribute incoming traffic across healthy servers and handle TLS termination", "Replace SQL schemas", "Store user passwords in plaintext"], 1, "Load balancers prevent single points of failure and improve throughput and security."),
    q("Cloud & Deployment", "Which metric focuses on how often an app is available and serving requests?", ["Uptime / Availability SLA", "Bundle color", "Git commit length", "Tab indentation"], 0, "Availability (e.g., 99.9%) tracks the percentage of time a service stays operational."),
    q("Cloud & Deployment", "What is a CDN (Content Delivery Network) primarily used for?", ["Running database migrations", "Caching and serving static assets from edge locations closer to users", "Managing SSH keys", "Scanning source code for lint rules"], 1, "CDNs drastically reduce latency for images, JS bundles, CSS, and media worldwide."),
    q("Cloud & Deployment", "What is a health check endpoint (e.g., /health) used for in cloud deployments?", ["Letting users reset passwords", "Allowing orchestrators to verify the instance is alive and ready for traffic", "Serving documentation PDFs", "Dropping test tables"], 1, "Orchestrators and load balancers rely on health checks to route traffic safely and restart unhealthy containers."),
  ],
  JavaScript: [
    q("JavaScript", "What is a closure in JavaScript?", ["A syntax error at EOF", "A function bundled with references to its lexical outer scope", "A JSON serialization method", "A strict-mode directive"], 1, "Closures allow inner functions to remember and access variables from their enclosing scope even after it returns."),
    q("JavaScript", "What is the output type of Promise.all([p1, p2])?", ["An array directly", "A single Promise resolving to an array of results (or rejecting on first failure)", "A generator object", "A callback integer"], 1, "Promise.all resolves when all input promises resolve, preserving result order, or rejects fast."),
    q("JavaScript", "Which event-loop queue runs before macrotasks like setTimeout?", ["Microtask queue (e.g., Promise.then)", "Disk I/O queue", "CSS paint queue", "Worker termination queue"], 0, "JavaScript drains the microtask queue completely before executing the next macrotask."),
    q("JavaScript", "What is the difference between === and == in JavaScript?", ["No difference", "=== checks both value and type without coercion; == performs type coercion", "== is only for strings", "=== only compares object references"], 1, "Strict equality (===) avoids subtle bugs caused by implicit type conversions."),
    q("JavaScript", "Which array method returns a new array containing only elements passing a condition?", ["map()", "filter()", "reduce()", "forEach()"], 1, "filter() keeps only items where the predicate callback returns true without mutating the original array."),
    q("JavaScript", "What does optional chaining (user?.profile?.email) do when profile is undefined?", ["Throws a TypeError", "Short-circuits and evaluates to undefined", "Returns an empty array", "Deletes user"], 1, "Optional chaining safely reads deeply nested properties without throwing on null or undefined."),
  ],
  React: [
    q("React", "Why does React require a unique `key` prop on list items?", ["To style elements with CSS", "To help React reconcile which items changed, were added, or removed", "To encrypt list data", "To enable flexbox"], 1, "Stable keys preserve component state and optimize virtual DOM updates across renders."),
    q("React", "When should you pass a cleanup function from useEffect?", ["To return JSX markup", "To cancel subscriptions, timers, or listeners before re-running or unmounting", "To update props directly", "To replace useState"], 1, "Cleanup functions prevent memory leaks and stale async updates."),
    q("React", "Which hook memoizes an expensive computed value between renders?", ["useMemo", "useRef", "useId", "useContext"], 0, "useMemo caches a derived calculation until one of its dependencies changes."),
    q("React", "What happens when you mutate a state array directly (e.g., items.push(x)) instead of creating a new reference?", ["React re-renders faster", "React may skip re-rendering because the object reference didn't change", "It automatically calls useEffect twice", "TypeScript deletes the item"], 1, "React relies on shallow reference equality to detect state updates."),
    q("React", "What is the purpose of lifting state up in React?", ["Move state into CSS variables", "Share synchronized state across sibling components via their closest common parent", "Avoid using props", "Run state on the database"], 1, "Lifting state establishes a single source of truth for cooperating components."),
    q("React", "Which hook stores a mutable value that persists across renders without triggering a re-render?", ["useState", "useRef", "useMemo", "useReducer"], 1, "useRef is ideal for DOM references and mutable instance values that shouldn't cause UI re-renders."),
  ],
  "Node.js": [
    q("Node.js", "How does Node.js handle thousands of concurrent I/O requests on a single thread?", ["By rejecting extra users", "Using an event-driven, non-blocking I/O loop", "By spawning one OS thread per byte", "By disabling TCP sockets"], 1, "Node delegates I/O operations asynchronously and processes callbacks on its event loop."),
    q("Node.js", "In Express, what is the purpose of calling next(err) inside middleware?", ["Restart the server", "Pass control directly to the error-handling middleware", "Cache the response", "Terminate Node immediately"], 1, "Passing an argument to next() skips normal routes and invokes Express error handlers."),
    q("Node.js", "Why are streams recommended when reading very large files in Node.js?", ["They convert text to SQL", "They process data in chunks instead of loading the entire file into memory", "They bypass disk permissions", "They skip UTF-8 encoding"], 1, "Streaming keeps memory usage low and starts sending responses faster."),
    q("Node.js", "Which file lists a Node project's dependencies and npm scripts?", ["tsconfig.json", "package.json", ".gitignore", "Dockerfile"], 1, "package.json defines metadata, dependencies, scripts, and module configuration."),
    q("Node.js", "What does process.env allow a Node application to access?", ["Browser cookies", "Runtime environment variables", "CSS styles", "GPU memory"], 1, "Environment variables store configuration like ports, URLs, and API keys outside code."),
    q("Node.js", "What is the purpose of CORS middleware in a Node.js API?", ["Encrypt database backups", "Control which browser origins are allowed to make cross-origin requests", "Compress JSON arrays", "Validate SQL joins"], 1, "CORS headers tell browsers which external origins may safely read API responses."),
  ],
  SQL: [
    q("SQL", "Which SQL JOIN returns all rows from the left table and matching rows from the right table?", ["INNER JOIN", "LEFT JOIN", "CROSS JOIN", "SELF JOIN"], 1, "LEFT JOIN preserves every left-table row and fills unmatched right-table columns with NULL."),
    q("SQL", "What is the difference between WHERE and HAVING in SQL?", ["They are identical", "WHERE filters rows before GROUP BY; HAVING filters grouped aggregates after GROUP BY", "HAVING only works on DELETE", "WHERE is for joins only"], 1, "Use WHERE on individual rows and HAVING on aggregate expressions like COUNT(*) > 5."),
    q("SQL", "Why are parameterized queries (prepared statements) critical in SQL apps?", ["They make queries prettier", "They prevent SQL injection by separating code from user data", "They disable indexes", "They convert tables to JSON"], 1, "Parameterized queries ensure user input is treated strictly as data, never executable SQL."),
    q("SQL", "What trade-off comes with adding too many database indexes?", ["Slower reads", "Faster reads at the cost of slower writes and extra storage space", "Broken foreign keys", "Loss of primary keys"], 1, "Every INSERT/UPDATE/DELETE must maintain associated indexes, adding write overhead."),
    q("SQL", "Which ACID property guarantees that a transaction either fully succeeds or fully rolls back?", ["Atomicity", "Consistency", "Isolation", "Durability"], 0, "Atomicity ensures partial updates are never left behind if an error occurs mid-transaction."),
    q("SQL", "Which SQL clause removes duplicate rows from a result set?", ["UNIQUE", "DISTINCT", "GROUP", "TRIM"], 1, "SELECT DISTINCT returns only unique combinations of the selected columns."),
  ],
  Git: [
    q("Git", "What is the difference between `git fetch` and `git pull`?", ["No difference", "fetch downloads remote changes without merging; pull fetches and integrates them", "pull deletes local branches", "fetch rewrites remote history"], 1, "Fetching lets you inspect remote updates before merging or rebasing them."),
    q("Git", "Which command creates a new commit that safely undoes a previous commit on a shared branch?", ["git reset --hard", "git revert", "git clean -fd", "git push --force"], 1, "git revert adds an inverse commit without rewriting shared history."),
    q("Git", "What does `git stash` do?", ["Deletes untracked repos", "Temporarily saves uncommitted working changes so you can switch context cleanly", "Uploads code to GitHub", "Squashes all commits"], 1, "Stashing shelves local edits so you can pull updates or switch branches and reapply them later."),
    q("Git", "When resolving a merge conflict, what do the `<<<<<<<`, `=======`, and `>>>>>>>` markers show?", ["Deleted branches", "Current branch changes versus incoming changes that need manual resolution", "Network latency", "Git LFS pointers"], 1, "You must keep the desired code, remove the markers, stage, and commit."),
    q("Git", "What is the primary purpose of `.gitignore`?", ["Encrypt passwords", "Tell Git which files or folders (e.g., node_modules, .env) should remain untracked", "Speed up HTTPS", "Format JavaScript"], 1, ".gitignore keeps build artifacts, dependencies, and local secrets out of commits."),
  ],
  Python: [
    q("Python", "Which Python data structure is immutable and can be used as a dictionary key?", ["list", "set", "tuple", "dict"], 2, "Tuples of hashable items are immutable and hashable, unlike lists or dicts."),
    q("Python", "What is the advantage of using a generator (`yield`) over building a full list?", ["Always sorts automatically", "Produces items lazily, dramatically reducing memory consumption", "Runs without Python", "Disables exceptions"], 1, "Generators yield one value at a time rather than storing the entire sequence in memory."),
    q("Python", "What does a Python virtual environment (`venv`) solve?", ["Faster Wi-Fi", "Isolates per-project dependencies and versions to prevent conflicts", "Compiles C++ code", "Replaces Git"], 1, "Virtual environments keep each project's installed packages independent."),
    q("Python", "What is a decorator in Python?", ["A CSS helper", "A function that wraps another function or class to extend its behavior", "A database index", "A loop counter"], 1, "Decorators (@syntax) enable reusable cross-cutting logic like logging, caching, or auth checks."),
    q("Python", "Why is `with open(file) as f:` preferred over manual `open()` and `close()`?", ["It doubles file size", "The context manager guarantees the file closes cleanly even if an exception occurs", "It converts files to CSV", "It skips permissions"], 1, "Context managers handle setup and guaranteed teardown automatically."),
  ],
  Statistics: [
    q("Statistics", "What does a p-value of 0.02 typically indicate when alpha = 0.05?", ["98% chance the null hypothesis is true", "The observed result is statistically significant, so we reject the null hypothesis", "The sample size is wrong", "The data has zero variance"], 1, "A p-value below 0.05 suggests the result is unlikely to occur by chance under the null hypothesis."),
    q("Statistics", "Which measure of central tendency is most resistant to extreme outliers?", ["Mean", "Median", "Range", "Variance"], 1, "The median depends only on the middle position, not extreme values."),
    q("Statistics", "What does standard deviation quantify?", ["The average category name", "How spread out values are around the mean", "The sample count", "The correlation slope"], 1, "Higher standard deviation indicates greater dispersion from the mean."),
    q("Statistics", "What is Type I error (false positive)?", ["Failing to detect a real effect", "Rejecting a true null hypothesis", "Using too much RAM", "Missing a CSV header"], 1, "Type I error occurs when you conclude an effect exists when it actually does not."),
    q("Statistics", "Why is correlation NOT equivalent to causation?", ["Correlation only works on text", "Two variables can move together due to coincidence or a confounding variable", "Causation requires mean = 0", "Correlation always equals 1"], 1, "Establishing causation typically requires controlled experiments or causal inference methods."),
  ],
  "Machine Learning": [
    q("Machine Learning", "What is overfitting in a machine learning model?", ["Model fails to learn even training data", "Model memorizes training noise and generalizes poorly to unseen data", "Dataset has too few columns", "Training completes too quickly"], 1, "Overfitting yields low training error but high validation/test error."),
    q("Machine Learning", "Which metric is usually better than accuracy for a highly imbalanced classification dataset?", ["F1-score or PR-AUC", "Raw row count", "Training epoch number", "Learning rate"], 0, "Accuracy can mislead when one class dominates; precision, recall, and F1 reveal minority-class performance."),
    q("Machine Learning", "Why do we split data into train, validation, and test sets?", ["To triple dataset size", "To tune models on validation data and measure unbiased final performance on held-out test data", "To hide missing values", "To speed up CSV loading"], 1, "Keeping a separate test set prevents data leakage and overly optimistic evaluations."),
    q("Machine Learning", "What is the purpose of L2 regularization (Ridge)?", ["Remove all features instantly", "Penalize large weights to reduce overfitting", "Increase training epochs", "Replace labels with random numbers"], 1, "Regularization discourages overly complex models by adding a weight penalty to the loss."),
    q("Machine Learning", "What causes data leakage during preprocessing?", ["Deleting duplicate rows", "Fitting scalers or encoders on the full dataset including test rows before splitting", "Using k-fold CV", "Shuffling training rows"], 1, "Transformations must be fit only on the training fold so test information never leaks in."),
  ],
  "Data Cleaning": [
    q("Data Cleaning", "Which strategy is appropriate when a numeric column has a few skewed values and missing entries?", ["Drop the entire table", "Impute with the median (which resists skew/outliers) or model-based imputation", "Replace with 999999", "Convert numbers to booleans"], 1, "Median imputation preserves central tendency better than mean when data is skewed."),
    q("Data Cleaning", "Why should duplicate records be checked before modeling or reporting?", ["Duplicates make charts colorful", "They inflate counts and bias model training and evaluation", "SQL forbids duplicates", "Pandas crashes on duplicates"], 1, "Exact or near duplicates can leak across train/test splits and skew KPI metrics."),
    q("Data Cleaning", "What is the difference between MCAR and MNAR missing data?", ["No difference", "MCAR misses completely at random; MNAR depends on the unobserved missing value itself", "MNAR only happens in JSON", "MCAR means 100% missing"], 1, "Understanding why data is missing determines whether simple imputation introduces bias."),
    q("Data Cleaning", "Which technique helps detect extreme numeric outliers quickly?", ["IQR (Interquartile Range) rule or Z-score", "Alphabetical sorting", "Lowercasing text", "Joining tables"], 0, "Values outside Q1 - 1.5*IQR or Q3 + 1.5*IQR are commonly flagged as outliers."),
    q("Data Cleaning", "What should you do when category labels contain inconsistent casing like 'USA', 'usa', and 'U.S.A.'?", ["Keep them separate", "Standardize and normalize them to a single canonical label", "Drop the column", "Replace them with timestamps"], 1, "Inconsistent labels split aggregations and create spurious sparse features."),
    q("Data Cleaning", "Why is schema validation useful in a data pipeline?", ["It changes fonts", "It catches unexpected types, nulls, or out-of-range values before downstream corruption", "It speeds up laptops", "It replaces SQL"], 1, "Automated checks catch dirty upstream data early before it breaks dashboards or models."),
  ],
  Experimentation: [
    q("Experimentation", "What is the purpose of randomization in an A/B test?", ["Make UI prettier", "Ensure treatment and control groups are comparable and minimize confounding bias", "Reduce server cost", "Force group A to win"], 1, "Random assignment balances known and unknown user traits across variants."),
    q("Experimentation", "Why is peeking at A/B test p-values every hour and stopping early dangerous?", ["It uses too much CSS", "It dramatically inflates the false-positive rate", "It deletes logs", "It breaks caching"], 1, "Repeated significance checks inflate Type I error unless sequential testing adjustments are used."),
    q("Experimentation", "What is statistical power in experiment design?", ["Server CPU wattage", "The probability of detecting a real effect when it genuinely exists (1 - beta)", "Number of buttons on a page", "Total revenue"], 1, "Higher power (commonly 80%+) reduces the risk of false negatives."),
    q("Experimentation", "What is a guardrail metric in an A/B experiment?", ["A metric you monitor to ensure a new feature doesn't silently harm critical health like latency or churn", "The sample ID", "The font size", "The test duration"], 1, "Guardrail metrics protect the business from regressions while optimizing the primary metric."),
    q("Experimentation", "What is Sample Ratio Mismatch (SRM)?", ["Too few icons", "When the observed traffic split differs significantly from the planned split (e.g., 52/48 vs 50/50)", "A fast query", "A winning variant"], 1, "SRM signals logging, randomization, or bucketing bugs that invalidate test results."),
    q("Experimentation", "Why should you define the Minimum Detectable Effect (MDE) before launching a test?", ["To choose colors", "To calculate the required sample size and ensure detected gains are practically meaningful", "To skip control groups", "To run forever"], 1, "MDE determines how large a change matters and how long the test must run."),
  ],
  Communication: [
    q("Communication", "When presenting analysis findings to non-technical stakeholders, what should you lead with?", ["Raw Python stack traces", "The key takeaway/recommendation and business impact first, backed by clear visuals", "Every intermediate CSV join", "All rejected hyperparameters"], 1, "Leading with the insight helps executives make decisions quickly before diving into details."),
    q("Communication", "Why is choosing the right chart type important for storytelling with data?", ["It looks complex", "Appropriate visuals communicate patterns accurately without misleading the audience", "Bar charts are illegal", "Pie charts work for 50 categories"], 1, "Line charts show trends, bar charts compare categories, and scatter plots show relationships."),
    q("Communication", "How should you communicate uncertainty or limitations in your model or report?", ["Hide them completely", "State assumptions, confidence intervals, and caveats clearly alongside recommendations", "Blame the team", "Remove the metrics"], 1, "Transparency builds stakeholder trust and prevents overconfident decisions."),
    q("Communication", "What makes an effective technical design document or PR description?", ["Zero text", "Clear problem statement, chosen approach, trade-offs, and verification steps", "Only screenshots", "Copied source code"], 1, "Structured summaries accelerate reviews and align teammates on decisions."),
    q("Communication", "When a project hits an unexpected blocker, what is the best stakeholder update?", ["Wait silently until deadline", "Flag the blocker early with impact, options considered, and a proposed path forward", "Cancel all meetings", "Ignore Slack"], 1, "Early, solution-oriented communication lets teams adapt timelines or scope smoothly."),
    q("Communication", "Why is tailoring vocabulary to your audience critical?", ["To sound intimidating", "So both engineers and business partners clearly understand the decisions and next steps", "To avoid questions", "To shorten URLs"], 1, "Shared language reduces misinterpretation across cross-functional teams."),
  ],
  "Deep Learning": [
    q("Deep Learning", "What is the role of an activation function like ReLU in a neural network?", ["Normalize filenames", "Introduce non-linearity so the network can learn complex patterns", "Delete weights", "Convert images to audio"], 1, "Without non-linear activations, stacked layers collapse into a single linear transformation."),
    q("Deep Learning", "What problem do residual/skip connections in ResNet help solve?", ["CSV parsing", "Vanishing gradients in very deep networks", "Slow DNS", "Over-sized fonts"], 1, "Skip connections give gradients a direct path during backpropagation."),
    q("Deep Learning", "What does Dropout do during training?", ["Increases batch size", "Randomly disables a fraction of neurons to prevent co-adaptation and reduce overfitting", "Compresses saved models", "Stops epochs early"], 1, "Dropout acts like training an implicit ensemble of smaller networks."),
    q("Deep Learning", "What is backpropagation used for?", ["Deploying Docker", "Computing gradients of the loss with respect to weights via the chain rule", "Loading datasets", "Splitting CSVs"], 1, "Optimizers like SGD or Adam use those gradients to update network weights."),
    q("Deep Learning", "Why is batch normalization often used between layers?", ["Shortens SQL", "Stabilizes layer input distributions and speeds up training", "Replaces loss functions", "Encrypts tensors"], 1, "Normalizing activations eases optimization and allows higher learning rates."),
  ],
  MLOps: [
    q("MLOps", "What is data drift in a production ML system?", ["Server hard drive corruption", "A shift in incoming feature distributions compared to training data", "Code formatting mismatch", "Git merge conflict"], 1, "Data drift degrades model accuracy even when code hasn't changed."),
    q("MLOps", "Why is a model registry important in MLOps?", ["It stores UI icons", "It versions models, metadata, metrics, and promotion stages (staging/prod)", "It deletes training data", "It speeds up HTML"], 1, "A registry enables reproducibility, auditing, and safe rollbacks."),
    q("MLOps", "What is the difference between shadow deployment and canary deployment?", ["Identical", "Shadow mirrors live traffic without impacting users; canary routes a small share of real responses to the new model", "Canary only runs offline", "Shadow shuts down prod"], 1, "Shadow mode safely tests latency and outputs before any user sees them."),
    q("MLOps", "What should be logged to guarantee an ML experiment is reproducible?", ["Only accuracy", "Data version, code commit, hyperparameters, random seed, and environment", "Laptop wallpaper", "User emails"], 1, "Tracking the full lineage lets any engineer re-run and verify results."),
    q("MLOps", "Why is monitoring inference latency crucial for online ML endpoints?", ["Affects UX and downstream timeouts", "Makes charts prettier", "Reduces training epochs", "Replaces unit tests"], 1, "Slow predictions cause request pileups and poor user experience."),
  ],
  Docker: [
    q("Docker", "What is the difference between a Docker image and a container?", ["No difference", "An image is a read-only template; a container is a running instance of that image", "A container builds images", "Images only work on Linux"], 1, "Multiple isolated containers can run from the same immutable image."),
    q("Docker", "Why are multi-stage Dockerfile builds recommended?", ["They make images larger", "They separate build tools from runtime artifacts to produce smaller, more secure final images", "They disable caching", "They require Kubernetes"], 1, "Keeping only runtime binaries reduces attack surface and pull times."),
    q("Docker", "What does a `.dockerignore` file accomplish?", ["Stops containers from running", "Excludes unnecessary files (like node_modules/.git) from the build context", "Encrypts secrets", "Opens port 80"], 1, "Smaller build contexts make Docker builds significantly faster and cleaner."),
    q("Docker", "How do you persist database data beyond a container's lifecycle?", ["Store it in /tmp inside the container", "Mount a Docker volume or bind mount", "Restart the container", "Use COPY in Dockerfile"], 1, "Containers have ephemeral filesystems; volumes survive container restarts and removals."),
    q("Docker", "What is the difference between CMD and ENTRYPOINT in a Dockerfile?", ["Always identical", "ENTRYPOINT sets the main executable; CMD provides default arguments that can be overridden", "CMD installs packages", "ENTRYPOINT exposes ports"], 1, "Combining them lets a container behave like a configurable CLI tool."),
  ],
  Kubernetes: [
    q("Kubernetes", "What is the smallest deployable unit in Kubernetes?", ["Cluster", "Node", "Pod", "Namespace"], 2, "A Pod wraps one or more tightly coupled containers sharing network and storage."),
    q("Kubernetes", "What Kubernetes object provides a stable virtual IP and DNS name for a set of Pods?", ["Service", "ConfigMap", "Job", "Volume"], 0, "Services route traffic reliably even as ephemeral Pod IPs change."),
    q("Kubernetes", "What is the difference between a Liveness Probe and a Readiness Probe?", ["No difference", "Liveness restarts a stuck container; Readiness controls whether it receives Service traffic", "Readiness deletes Nodes", "Liveness creates Secrets"], 1, "Proper probes ensure zero-downtime rollouts and automatic self-healing."),
    q("Kubernetes", "What does a Deployment manage?", ["DNS registrars", "Declarative updates and replica counts for Pods via ReplicaSets", "SSH logins", "Local Git branches"], 1, "Deployments handle rolling updates, scaling, and rollbacks."),
    q("Kubernetes", "Where should sensitive credentials be stored in Kubernetes?", ["Plaintext in ConfigMap", "Kubernetes Secrets (with RBAC and encryption at rest)", "Inside Dockerfile ENV", "In public Git repos"], 1, "Secrets decouple sensitive data from configs and container images."),
  ],
  "CI/CD": [
    q("CI/CD", "What is the primary goal of Continuous Delivery?", ["Manual monthly releases", "Keeping code always in a deployable state with automated build, test, and staging checks", "Eliminating code review", "Skipping QA"], 1, "Continuous Delivery makes production releases low-risk and repeatable."),
    q("CI/CD", "Which step should run fastest and earliest in a CI pipeline?", ["Full E2E browser suite", "Linting, type checks, and unit tests", "Load testing", "Backup verification"], 1, "Fast feedback catches common mistakes in seconds before costly stages run."),
    q("CI/CD", "What is a canary release?", ["Turning off staging", "Gradually rolling a new version to a small subset of users before full rollout", "Reverting every commit", "Running without monitoring"], 1, "Canaries limit blast radius if unexpected issues appear in production."),
    q("CI/CD", "Why should build artifacts be promoted across environments instead of rebuilt per environment?", ["Saves disk space only", "Guarantees the exact tested artifact is what reaches production", "Disables env vars", "Skips security scans"], 1, "Build once, deploy many prevents subtle differences between staging and prod."),
    q("CI/CD", "What helps prevent secrets from accidentally leaking into CI logs?", ["Echoing every env var", "Using masked secrets stored in the CI provider's vault", "Printing configs in JSON", "Disabling auth"], 1, "CI platforms automatically redact registered secret values from console output."),
  ],
  "System Design": [
    q("System Design", "What is the main benefit of adding a cache (e.g., Redis) in front of a database?", ["Replaces backups", "Serves hot reads from memory with far lower latency and reduces DB load", "Enforces foreign keys", "Compiles JS"], 1, "In-memory caching protects relational databases from repetitive read spikes."),
    q("System Design", "When should you choose an asynchronous message queue (e.g., Kafka/RabbitMQ)?", ["Reading a single user row", "Decoupling slow background tasks (emails, notifications, video processing) from user requests", "Rendering CSS", "Validating form inputs"], 1, "Queues improve responsiveness, absorb traffic spikes, and enable retries."),
    q("System Design", "What is rate limiting used for in distributed APIs?", ["Make responses slower", "Protect services from abuse, DDoS spikes, and noisy neighbors", "Encrypt payloads", "Compress SQL"], 1, "Algorithms like token bucket or sliding window cap requests per client."),
    q("System Design", "What is database sharding?", ["Backing up a DB", "Horizontally partitioning data across multiple database instances", "Adding a NOT NULL rule", "Running SELECT *"], 1, "Sharding scales write and storage capacity beyond a single database node."),
    q("System Design", "What does the CAP theorem state for distributed data stores?", ["Choose 3 of 3 always", "Under a network partition, a system must trade off between Consistency and Availability", "CPU always limits memory", "APIs must be synchronous"], 1, "When partitions happen, distributed stores prioritize either CP or AP."),
  ],
  Linux: [
    q("Linux", "What permission does `chmod 640 file.txt` grant?", ["rwx for everyone", "rw- for owner, r-- for group, none for others", "r-- for owner only", "rwx for group"], 1, "6 = read+write (4+2), 4 = read, 0 = no permissions."),
    q("Linux", "Which command shows live CPU and memory usage of running processes?", ["pwd", "top (or htop)", "touch", "mkdir"], 1, "top/htop displays real-time process resource utilization."),
    q("Linux", "What does the pipe operator `|` do in a Linux shell?", ["Runs commands in reverse", "Sends stdout of the left command into stdin of the right command", "Deletes a file", "Starts a background job"], 1, "Piping lets you chain small focused tools like `grep` and `wc`."),
    q("Linux", "Which command safely inspects the last 100 lines of a live log file?", ["rm -rf", "tail -n 100 -f app.log", "ls -la", "chmod +x"], 1, "`tail -f` streams appended log lines continuously."),
    q("Linux", "What does `ps aux | grep node` help you find?", ["Installed npm packages", "Running Node.js processes and their PIDs", "Disk partitions", "DNS records"], 1, "Combining `ps` with `grep` locates active processes quickly."),
  ],
};

// Map alternate skill names to existing banks cleanly
const SKILL_ALIASES = {
  Cloud: "Cloud & Deployment",
  "Software Testing": "Testing",
  "Data Engineering": "SQL",
  "Data Visualization": "Communication",
  "Infrastructure as Code": "Cloud & Deployment",
  Monitoring: "Cloud & Deployment",
  Networking: "Cloud & Deployment",
  "Network Security": "Linux",
  SIEM: "Linux",
  "Threat Analysis": "Linux",
  "Security Frameworks": "REST APIs",
  "Vulnerability Assessment": "Testing",
  "Cloud Security": "Cloud & Deployment",
  "App Architecture": "System Design",
  "Local Storage": "SQL",
  "Jetpack Compose": "React",
  "Android SDK": "JavaScript",
  Kotlin: "JavaScript",
};

const ROLE_FALLBACK_SKILLS = {
  "Full Stack Engineer": ["REST APIs", "Testing", "Cloud & Deployment", "JavaScript", "React", "Node.js", "SQL", "Git"],
  "Data Scientist": ["Python", "Statistics", "Machine Learning", "Data Cleaning", "Experimentation", "Communication", "SQL"],
  "Machine Learning Engineer": ["Python", "Machine Learning", "Deep Learning", "MLOps", "Docker", "Cloud & Deployment", "System Design"],
  "DevOps Engineer": ["Linux", "Docker", "Kubernetes", "CI/CD", "Cloud & Deployment", "Git", "System Design"],
  "Cybersecurity Analyst": ["Linux", "Cloud & Deployment", "REST APIs", "Testing", "System Design", "Python"],
  "Android Developer": ["Testing", "REST APIs", "SQL", "Git", "System Design", "JavaScript"],
};

function hashSeed(input) {
  let h = 2166136261;
  const str = String(input || "seed");
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededShuffle(items, seedNumber) {
  const arr = [...items];
  let s = seedNumber || 1;
  const rand = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function getPoolForSkill(skillName) {
  const direct = QUESTION_BANK[skillName];
  if (direct && direct.length > 0) {
    return direct.map((item) => ({ ...item, skill: skillName }));
  }
  const alias = SKILL_ALIASES[skillName];
  if (alias && QUESTION_BANK[alias]) {
    return QUESTION_BANK[alias].map((item) => ({ ...item, skill: skillName }));
  }
  // Return generic skill-contextual questions if a custom skill is not in bank
  return [
    q(skillName, `What is the best first step when building job-ready proficiency in ${skillName}?`, [
      `Memorize terminology without writing code`,
      `Learn core concepts and build a small hands-on ${skillName} project`,
      `Skip documentation completely`,
      `Only watch summaries without practicing`,
    ], 1, `Applying ${skillName} in a focused project cements fundamentals faster than passive reading.`),
    q(skillName, `How can you best demonstrate ${skillName} competence during a technical interview?`, [
      `Claim expertise without examples`,
      `Walk through a real problem you solved using ${skillName}, trade-offs, and results`,
      `Change the topic immediately`,
      `Focus only on unrelated tools`,
    ], 1, `Concrete project examples with measurable outcomes provide credible evidence of ${skillName}.`),
    q(skillName, `When debugging an unexpected issue involving ${skillName}, what approach is most reliable?`, [
      `Guess random fixes in production`,
      `Reproduce the issue in isolation, inspect logs/errors, and test one hypothesis at a time`,
      `Delete the entire feature`,
      `Ignore the failing test`,
    ], 1, `Systematic reproduction and isolation pinpoints root causes reliably.`),
  ];
}

export function generateInterviewQuestions({
  missingSkills = [],
  targetRole = "Full Stack Engineer",
  seed = Date.now(),
}) {
  const TOTAL = 15;
  const cleanMissing = Array.from(
    new Set((missingSkills || []).map((s) => String(s).trim()).filter(Boolean)),
  );
  const roleSkills = ROLE_FALLBACK_SKILLS[targetRole] || ROLE_FALLBACK_SKILLS["Full Stack Engineer"];
  const sourceSkills = cleanMissing.length > 0 ? cleanMissing : roleSkills;

  const seedNum = hashSeed(`${targetRole}|${sourceSkills.join(",")}|${seed}`);
  const picked = [];
  const usedQuestions = new Set();

  // Compute balanced per-skill quotas summing to 15
  // e.g. 3 missing skills -> [5, 5, 5]; 2 missing -> [8, 7]; 4 missing -> [4, 4, 4, 3]
  const baseQuota = Math.floor(TOTAL / sourceSkills.length);
  let remainder = TOTAL % sourceSkills.length;

  sourceSkills.forEach((skill, idx) => {
    const quota = baseQuota + (remainder > 0 ? 1 : 0);
    if (remainder > 0) remainder -= 1;

    const pool = seededShuffle(getPoolForSkill(skill), seedNum + idx * 97);
    let added = 0;
    for (const item of pool) {
      if (added >= quota) break;
      const key = item.question.toLowerCase();
      if (usedQuestions.has(key)) continue;
      usedQuestions.add(key);
      picked.push({
        ...item,
        id: `iq-${picked.length + 1}-${seedNum.toString(36)}`,
      });
      added += 1;
    }
  });

  // Top up from role skills & general bank if fewer than 15 unique questions were picked
  if (picked.length < TOTAL) {
    const fallbackPool = seededShuffle(
      [
        ...roleSkills.flatMap((skill) => getPoolForSkill(skill)),
        ...Object.values(QUESTION_BANK).flat(),
      ],
      seedNum + 541,
    );
    for (const item of fallbackPool) {
      if (picked.length >= TOTAL) break;
      const key = item.question.toLowerCase();
      if (usedQuestions.has(key)) continue;
      usedQuestions.add(key);
      picked.push({
        ...item,
        id: `iq-${picked.length + 1}-${seedNum.toString(36)}`,
      });
    }
  }

  return picked.slice(0, TOTAL);
}

// Short practice set for AI Mentor. Prefer questions that are not already
// in the user's Interview Prep quiz or earlier mentor replies.
export function pickPracticeQuestions({
  skills = [],
  excludeQuestions = [],
  historyText = "",
  count = 4,
  seed = Date.now(),
}) {
  const cleanSkills = Array.from(
    new Set((skills || []).map((skill) => String(skill).trim()).filter(Boolean)),
  );
  const sourceSkills = cleanSkills.length > 0 ? cleanSkills : ["REST APIs", "Testing", "Cloud & Deployment"];
  const exclude = new Set(
    (excludeQuestions || []).map((question) => String(question || "").trim().toLowerCase()).filter(Boolean),
  );
  const history = String(historyText || "").toLowerCase();
  const seedNum = hashSeed(`${sourceSkills.join("|")}|${seed}`);
  const pool = seededShuffle(
    sourceSkills.flatMap((skill, index) =>
      seededShuffle(getPoolForSkill(skill), seedNum + index * 17),
    ),
    seedNum,
  );

  const picked = [];
  const used = new Set();

  function take(item, { ignoreHistory = false, ignoreExclude = false } = {}) {
    const key = String(item.question || "").trim().toLowerCase();
    if (!key || used.has(key)) return false;
    if (!ignoreExclude && exclude.has(key)) return false;
    if (!ignoreHistory && history.includes(key)) return false;
    used.add(key);
    picked.push(item);
    return true;
  }

  for (const item of pool) {
    if (picked.length >= count) break;
    take(item);
  }
  if (picked.length < count) {
    for (const item of pool) {
      if (picked.length >= count) break;
      take(item, { ignoreHistory: true });
    }
  }
  if (picked.length < count) {
    for (const item of pool) {
      if (picked.length >= count) break;
      take(item, { ignoreHistory: true, ignoreExclude: true });
    }
  }

  return picked.slice(0, count);
}
