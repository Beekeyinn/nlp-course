// 6.2.2 Retrieval-augmented generation (focus topic). Plain data, no DOM.
// Numbers: js/core/rag.js chunkCount, retrieve, rerank, groundedness; retrieval.js chunkSpans; generation.js contextBudget. Bound in app/src/subjects/u6-2-2.js.
const T = String.raw;

export const subject = {
  id: "u6-2-2",
  title: "Retrieval-augmented generation",
  theory: [
    {
      label: "Why RAG",
      points: [
        "A language model's knowledge sits in its weights: general, frozen at training time, and missing private or recent facts.",
        "Retrieval-augmented generation (RAG) first searches an external document collection, then asks the model to answer from the retrieved text.",
        "It does not retrain the model; it supplies evidence at inference time.",
      ],
      figure: "Two memory boxes joined to a generator: parametric memory (model weights, frozen) and external memory (documents, refreshable), with the retrieval arrow lit only in the RAG case.",
      pitfalls: [
        {
          lead: "RAG does not retrain the model",
          text: "The weights are unchanged; only the prompt changes. Say it supplies evidence at inference time.",
        },
      ],
    },
    {
      label: "Two pipelines",
      points: [
        "Offline indexing prepares knowledge: documents, chunk, embed, index with metadata.",
        "Online querying answers questions: question, embed the query with the same model, retrieve the nearest chunks, build the prompt, generate a grounded answer.",
        "Indexing can be slow because it runs when content changes; retrieval must be fast because it runs per question.",
      ],
      figure: "Two rows of boxes, offline above and online below, joined at the index; packets carrying shapes: documents, chunks, vectors, vector index, query vector, top-k chunks, prompt, answer.",
      pitfalls: [
        {
          lead: "Same embedding model for chunks and queries",
          text: "Vectors from two different models live in different spaces, and cosine between them is meaningless.",
        },
      ],
    },
    {
      label: "Chunking",
      points: [
        "Retrieval works on passages, not whole files.",
        "Large chunks hold more context but make retrieval less precise; small chunks are precise but may split a fact.",
        "Overlap keeps continuity at the cost of a bigger index.",
        "A 1,000-word document with chunks of 200 words and overlap 50 moves 150 words each time and gives 7 chunks.",
      ],
      formula: T`n_{\text{chunks}}=1+\operatorname{ceil}\!\left(\dfrac{L-s}{s-o}\right)=1+\operatorname{ceil}\!\left(\dfrac{1000-200}{200-50}\right)=1+\operatorname{ceil}(5.33)=7
N=D\,n_{\text{chunks}}`,
      inWords: "after the first chunk, each further chunk advances by the size minus the overlap, so count how many strides fit in the rest of the document and round up. Every document gives the same count, so the collection holds the document count times that.",
      symbols: [
        { sym: "$n_{\\text{chunks}}$", means: "number of chunks one document gives" },
        { sym: "$L$", means: "length of the document in words" },
        { sym: "$s$", means: "chunk size in words" },
        { sym: "$o$", means: "overlap in words: the words two neighbouring chunks share" },
        { sym: "$s-o$", means: "the stride: how far each new chunk starts after the one before" },
        { sym: "$D$", means: "number of documents in the collection" },
        { sym: "$N$", means: "number of chunks in the whole collection: the length of the index" },
        { sym: "$\\operatorname{ceil}$", means: "round up to the next whole number, which counts the short last chunk" },
      ],
      figure: "A 1,000-word bar cut into overlapping windows of 200 words, each shifted 150 words; overlaps shaded; the last window ends at the document end; a counter reads 7.",
      pitfalls: [
        {
          lead: "Stride, not size",
          text: "Dividing the length by the size gives 5, which is wrong. The size minus the overlap is the step, and the ceiling counts the short last window, so the answer is 7.",
        },
      ],
    },
    {
      label: "Retrieve the evidence",
      points: [
        "The question “How long do I have to request an assessment review?” is embedded and compared by cosine with every chunk vector.",
        "Toy tf-idf scores: {{all.0.id}} {{f.all.0.score}}, {{all.1.id}} {{f.all.1.score}}, {{all.2.id}} {{f.all.2.score}}, {{all.3.id}} {{f.all.3.score}}.",
        "The top 3 become evidence; C04, a parking-permit chunk, is left out.",
        "A high score is a signal, not proof the chunk is correct.",
      ],
      formula: T`\cos(q,c)=\dfrac{q\cdot c}{\lVert q\rVert\,\lVert c\rVert}`,
      inWords: "multiply the matching numbers of the question vector and a chunk vector and add them, then divide by the two vector lengths.",
      symbols: [
        { sym: "$\\cos(q,c)$", means: "cosine similarity of the question and one chunk: the retrieval score" },
        { sym: "$q$", means: "the question embedding, one vector" },
        { sym: "$c$", means: "one chunk embedding, a vector of the same length as the question's" },
        { sym: "$q\\cdot c$", means: "dot product: multiply matching numbers, then add" },
        { sym: "$\\lVert q\\rVert$", means: "the length of the question vector" },
        { sym: "$\\lVert c\\rVert$", means: "the length of the chunk vector" },
      ],
      figure: "Query vector and four chunk cards ranked by their computed scores; the top three move into an evidence tray and the parking chunk falls away.",
      pitfalls: [
        {
          lead: "Top-k is a count, not a pass mark",
          text: "{{all.2.id}} scores {{f.all.2.score}} and enters only because k is {{topK}}. With k = 2 it is left out, and with a large k a poor chunk would enter too. Choose k deliberately.",
        },
      ],
    },
    {
      label: "Rerank the kept chunks",
      points: [
        "Reranking re-scores the kept chunks with a second signal before the prompt is built.",
        "Coverage is the share of the question's content words that a chunk contains.",
        "Here the retrieval score and the coverage count equally, so a chunk that covers more of the question can move up.",
      ],
      formula: T`r=w\cos(q,c)+w\,v`,
      inWords: "give the retrieval score and the coverage the same weight and add them; a higher total ranks the chunk earlier.",
      symbols: [
        { sym: "$r$", means: "the rerank score of one kept chunk" },
        { sym: "$w$", means: "the weight each of the two parts gets; both parts use the same weight" },
        { sym: "$\\cos(q,c)$", means: "the retrieval score of the chunk against the question" },
        { sym: "$v$", means: "coverage: the share of the question's content words found in the chunk" },
      ],
      figure: "Three kept chunk cards, each with a retrieval bar and a coverage bar that add into a rerank bar; the cards are sorted by the rerank bar.",
    },
    {
      label: "Build the prompt",
      points: [
        "The prompt separates instructions, evidence and question.",
        "Instruction: Answer only from the supplied context. If the answer is not supported, say that the context is insufficient.",
        "Then labelled chunks such as [C08] and [C17], then the question.",
        "Clear labels let the model cite and keep evidence apart from instructions.",
      ],
      formula: T`n_{\text{prompt}}=n_{\text{sys}}+\sum_{i=1}^{k}n_i+n_{\text{q}}`,
      inWords: "add the tokens of the rule, of each kept chunk and of the question; one word counts as one token here.",
      symbols: [
        { sym: "$n_{\\text{prompt}}$", means: "tokens in the whole prompt" },
        { sym: "$n_{\\text{sys}}$", means: "tokens taken by the rule that tells the model how to answer" },
        { sym: "$n_i$", means: "tokens in the i-th kept chunk" },
        { sym: "$i$", means: "position of a kept chunk, counting from 1" },
        { sym: "$k$", means: "how many chunks are kept: the top k" },
        { sym: "$n_{\\text{q}}$", means: "tokens taken by the question" },
      ],
      figure: "Prompt drawn as three coloured bands: system rule, context blocks with ids [C08] and [C17], and the question at the bottom.",
    },
    {
      label: "Grounded generation",
      points: [
        "The model writes an answer conditioned on the chunks and cites each claim by chunk id. For the review question the supported claims are the 10-working-day window [C17] and what the request must include [C08].",
        "If the evidence is missing, the system should say so rather than guess.",
      ],
      formula: T`\text{support}=\dfrac{\#\{\text{content words found in the chunk}\}}{\#\{\text{content words of the sentence}\}}\qquad \text{supported if }\text{support}\ge\theta`,
      inWords: "a sentence's support is the share of its content words that its best chunk contains; it counts as supported when that share reaches the threshold.",
      symbols: [
        { sym: "$\\text{support}$", means: "share of a sentence's content words found in its best chunk, from 0 to 1" },
        { sym: "$\\theta$", means: "the threshold: a sentence is supported when its support is at least this" },
      ],
      figure: "Answer sentences each linked by a thin line to the chunk that supports them; a sentence with no line is marked red and the system shows abstain.",
      pitfalls: [
        {
          lead: "RAG reduces hallucination, it does not remove it",
          text: "If retrieval returns the wrong or an outdated chunk, the model can still answer confidently from it. Measure retrieval and grounding.",
        },
      ],
    },
    {
      label: "Evaluate each part",
      points: [
        "Judge retrieval, generation and grounding separately, so you know which failed.",
        "Retrieval: Recall@k, Precision@k, MRR, nDCG. Generation: correctness, relevance, completeness. Grounding: faithfulness and citation correctness.",
        "If Recall@5 is poor, fix retrieval; if it is high but answers are wrong, inspect the prompt, ordering and generation.",
      ],
      figure: "Three meters labelled retrieval, generation and grounding; a failing meter points to the stage to debug.",
      pitfalls: [
        {
          lead: "Do not blame the model first",
          text: "Inspect the retrieved chunks, the corpus and the final prompt before changing the generator. Failures often start in chunking or retrieval.",
        },
        {
          lead: "Two meanings of Recall@k",
          text: "Another common notation calls at least one relevant chunk in the top k Recall@k, which this site calls the hit rate. Recall@k here divides by all relevant chunks that exist; use that form unless a question says otherwise.",
        },
      ],
    },
    {
      label: "RAG, fine-tuning and long context",
      points: [
        "RAG keeps knowledge outside the model, so updating means re-indexing documents, and it can cite sources.",
        "Fine-tuning changes the model's behaviour or style; it is not a fast way to add facts.",
        "A long context window can hold many pages, but RAG keeps prompts short and scales to far larger collections.",
        "Many systems combine them.",
      ],
      figure: "Three-row table: RAG, fine-tuning, long context, with columns update cost, citations, collection size.",
    },
    {
      label: "The three approaches side by side",
      points: [
        "Compare them on the same questions: what changes, how knowledge is updated, whether sources can be cited, and how large a collection each handles.",
        "The long-context column is a general guide: details vary with the model and the prompt length.",
      ],
      table: {
        caption: "RAG, fine-tuning and long context compared",
        cols: ["Question", "RAG", "Fine-tuning", "Long context"],
        rows: [
          ["What changes", "The prompt: retrieved chunks are added at question time.", "The weights: behaviour and style are trained in.", "The prompt: whole documents are pasted in."],
          ["Updating knowledge", "Re-index the changed documents; no training.", "Train again, which is slow and costly.", "Paste the new text in; nothing is stored."],
          ["Citations", "Chunk ids point back to the sources.", "Facts sit in the weights, so there is no source to cite.", "The model can usually quote the passage it used."],
          ["Collection size", "Scales to very large collections, as only the top chunks enter the prompt.", "Not a document store: it suits behaviour, not lookup.", "Limited by the window, so a large collection does not fit."],
          ["Main risk", "A wrong or outdated chunk is retrieved.", "New facts are learned unreliably and old ones can drift.", "Cost grows with the prompt, and details can be missed in a very long one."],
        ],
      },
      figure: "A table with the three approaches as columns and five questions as rows; no drawing.",
    },
    {
      label: "How many chunks fit the prompt",
      points: [
        "The prompt must hold the rule, the chunks and the question, and still leave room for the answer.",
        "Every chunk costs its full length in tokens, so k is capped by the window as well as by relevance.",
        "The tokens kept for the answer are the reserve; context never fills them.",
      ],
      formula: T`k_{\max}=\operatorname{floor}\!\left(\dfrac{W-n_{\text{sys}}-n_{\text{q}}-n_{\text{reserve}}}{n_{\text{full}}}\right)`,
      inWords: "take everything that is not a chunk away from the window, then count how many whole chunks fit in what is left.",
      symbols: [
        { sym: "$k_{\\max}$", means: "the largest number of chunks the prompt can hold" },
        { sym: "$W$", means: "the context window: the most tokens the model reads at once" },
        { sym: "$n_{\\text{sys}}$", means: "tokens taken by the rule that tells the model how to answer" },
        { sym: "$n_{\\text{q}}$", means: "tokens taken by the question" },
        { sym: "$n_{\\text{reserve}}$", means: "tokens kept free for the answer" },
        { sym: "$n_{\\text{full}}$", means: "tokens in one full chunk" },
        { sym: "$\\operatorname{floor}$", means: "round down to a whole number, because part of a chunk does not fit" },
      ],
      pitfalls: [
        {
          lead: "Round down, never up",
          text: "A chunk that only half fits is cut off or left out. Use the whole number below the ratio, and keep the reserve out of the room for context.",
        },
      ],
      figure: "A window bar split into rule, question, reserve and a row of equal chunk blocks that stop at the last whole block.",
    },
    {
      label: "Remember",
      points: [
        "RAG searches a collection first, then answers from what it found.",
        "Each chunk starts one stride on: the size minus the overlap.",
        "Use one embedding model for chunks and questions.",
        "Chunks that fit: window minus rule, question and reserve, over chunk size, rounded down.",
        "RAG reduces hallucination but does not remove it.",
      ],
      figure: "Five short lines, no drawing.",
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u6-2-2.js.
  intuition: {
    text: "RAG answers from evidence found at question time. Documents are cut into overlapping chunks: with {{size}}-word chunks and {{overlap}} words of overlap, a {{length}}-word document gives {{count}} chunks. The retriever scores every chunk against the question and keeps the top {{topK}}; the best here is {{retrieved.0.id}}. Those chunks fill the prompt, so a larger k leaves less room. The answer must cite the chunks it used.",
    figure: "Two controlled panels. Chunking: sliders for chunk size and overlap redraw one bar per window over a 1,000-word line, with the stride, the chunk count and the count for the whole collection printed. Top-k: a slider for k fills the prompt stack with the best k chunks, the running token total and the free room; a prompt over the budget is flagged in words. Every value is printed as text.",
  },
  workItOut: {
    kind: "calc",
    question: T`A handbook holds {{docs}} documents of {{length}} words each. Each is cut into chunks of {{size}} words with {{overlap}} words of overlap. Find the stride, the chunks per document and the total. Further parts take a toy retriever's scores as given, rerank, build a prompt, fit chunks, write a cited answer and check it. Give scores to four decimals. Trap: round the chunk count up; length over size is wrong.`,
    steps: [
      {
        label: "Find the stride",
        formula: T`\text{stride}=s-o`,
        inWords: "subtract the overlap from the chunk size: that is how far each chunk starts after the one before it.",
        calc: T`$s$ = {{size}}, $o$ = {{overlap}}
stride $= s-o$ = {{size}} − {{overlap}} = {{stride}}`,
        why: "Each chunk repeats the overlap, so only the rest of its length is new ground.",
      },
      {
        label: "Count the chunks of one document",
        formula: T`n_{\text{chunks}}=1+\operatorname{ceil}\!\left(\dfrac{L-s}{s-o}\right)`,
        inWords: "after the first chunk, count how many strides fit in the rest of the document, rounding up.",
        calc: T`$L$ = {{length}}, $s$ = {{size}}, stride = {{stride}}
$n_{\text{chunks}}$ = 1 + ceil(({{length}} − {{size}}) / {{stride}}) = 1 + ceil({{f.ratio}}) = 1 + {{ceilRatio}} = {{count}}`,
        why: "The ceiling counts the short last chunk, which starts at word {{lastStart}} and holds {{lastWords}} words.",
      },
      {
        label: "Count the chunks of the collection",
        formula: T`N=D\,n_{\text{chunks}}`,
        inWords: "every document gives the same number of chunks, so multiply that number by the number of documents.",
        calc: T`$D$ = {{docs}} documents, $n_{\text{chunks}}$ = {{count}}
$N$ = {{docs}} × {{count}} = {{total}} chunks to embed and store`,
        why: "Each chunk becomes one vector, so the index is the number of chunks long, not the number of documents.",
      },
      {
        ask: T`A toy retriever has scored the four chunks: {{all.0.id}} {{f.all.0.score}}, {{all.1.id}} {{f.all.1.score}}, {{all.2.id}} {{f.all.2.score}}, {{all.3.id}} {{f.all.3.score}}. Keep the top {{topK}}.`,
        label: "Rank the chunks and keep the top k",
        formula: T`\cos(q,c)=\dfrac{q\cdot c}{\lVert q\rVert\,\lVert c\rVert}`,
        inWords: "the retriever gives each chunk the cosine of its vector with the question vector: the dot product over the two lengths.",
        calc: T`rank {{all.0.rank}}: {{all.0.id}} {{f.all.0.score}}, kept
rank {{all.1.rank}}: {{all.1.id}} {{f.all.1.score}}, kept
rank {{all.2.rank}}: {{all.2.id}} {{f.all.2.score}}, kept
rank {{all.3.rank}}: {{all.3.id}} {{f.all.3.score}}, left out
top {{topK}}: {{all.0.id}}, {{all.1.id}}, {{all.2.id}}`,
        why: "The scores are given here. A toy tf-idf cosine over word counts stands in for an embedding cosine; only the order matters, because the top k are kept.",
      },
      {
        ask: T`Rerank the kept chunks with weight {{m.w}} on the score and {{m.w}} on coverage, given as {{reranked.0.id}} {{f.reranked.0.coverage}}, {{reranked.1.id}} {{f.reranked.1.coverage}}, {{reranked.2.id}} {{f.reranked.2.coverage}}.`,
        label: "Rerank the kept chunks",
        formula: T`r=w\cos(q,c)+w\,v`,
        inWords: "weigh the retrieval score and the coverage equally and add them; the higher total ranks first.",
        calc: T`$w$ = {{m.w}}
{{reranked.0.id}}: $r$ = {{m.w}}·{{f.reranked.0.score}} + {{m.w}}·{{f.reranked.0.coverage}} = {{f.reranked.0.rerankScore}}
{{reranked.1.id}}: $r$ = {{m.w}}·{{f.reranked.1.score}} + {{m.w}}·{{f.reranked.1.coverage}} = {{f.reranked.1.rerankScore}}
{{reranked.2.id}}: $r$ = {{m.w}}·{{f.reranked.2.score}} + {{m.w}}·{{f.reranked.2.coverage}} = {{f.reranked.2.rerankScore}}`,
        why: "Coverage is the share of the question's words a chunk holds. Reranking changes the order only when coverage disagrees with the score; here the order stays {{reranked.0.id}}, {{reranked.1.id}}, {{reranked.2.id}}. By hand, {{reranked.0.id}} and {{reranked.2.id}} end on a five in the fifth decimal; round them up to match the exact values.",
      },
      {
        ask: T`Count the prompt: the rule has {{rag.prompt.segments.0.tokens}} tokens, {{rag.prompt.segments.1.label}} {{rag.prompt.segments.1.tokens}}, {{rag.prompt.segments.2.label}} {{rag.prompt.segments.2.tokens}}, {{rag.prompt.segments.3.label}} {{rag.prompt.segments.3.tokens}}, the question {{rag.prompt.segments.4.tokens}}.`,
        label: "Build the prompt",
        formula: T`n_{\text{prompt}}=n_{\text{sys}}+\sum_{i=1}^{k}n_i+n_{\text{q}}`,
        inWords: "add the tokens of the rule, of every kept chunk and of the question; one word counts as one token here.",
        calc: T`$n_{\text{sys}}$ = {{rag.prompt.segments.0.tokens}}, $n_{\text{q}}$ = {{rag.prompt.segments.4.tokens}}, chunks in reranked order: {{rag.prompt.segments.1.label}} {{rag.prompt.segments.1.tokens}}, {{rag.prompt.segments.2.label}} {{rag.prompt.segments.2.tokens}}, {{rag.prompt.segments.3.label}} {{rag.prompt.segments.3.tokens}}
$n_{\text{prompt}}$ = {{rag.prompt.segments.0.tokens}} + {{rag.prompt.segments.1.tokens}} + {{rag.prompt.segments.2.tokens}} + {{rag.prompt.segments.3.tokens}} + {{rag.prompt.segments.4.tokens}} = {{rag.prompt.total}} tokens`,
        why: "The rule comes first, the chunks follow best first, and the question comes last, closest to where the model starts writing.",
      },
      {
        ask: T`The window holds {{bud.window}} tokens with {{bud.reserve}} kept for the answer; a full chunk is {{bud.chunk}} tokens. How many fit beside the rule and question?`,
        label: "Check how many full chunks fit",
        formula: T`\text{room}=W-n_{\text{sys}}-n_{\text{q}}-n_{\text{reserve}}\qquad k_{\max}=\operatorname{floor}\!\left(\dfrac{\text{room}}{n_{\text{full}}}\right)`,
        inWords: "take the rule, the question and the reserve away from the window, then count how many whole chunks fit in what is left.",
        calc: T`$W$ = {{bud.window}}, $n_{\text{sys}}$ = {{bud.system}}, $n_{\text{q}}$ = {{bud.query}}, $n_{\text{reserve}}$ = {{bud.reserve}}, $n_{\text{full}}$ = {{bud.chunk}}
room = {{bud.window}} − {{bud.system}} − {{bud.query}} − {{bud.reserve}} = {{bud.room}}
$k_{\max}$ = floor({{bud.room}} / {{bud.chunk}}) = floor({{f.bud.ratio}}) = {{bud.fit}}`,
        why: "Full-size chunks of {{bud.chunk}} tokens in a window of {{bud.window}}: the {{bud.fit}} chunks ({{bud.chunkTokens}} tokens) together with the rule, question and reserve use {{bud.used}}, leaving {{bud.spare}}.",
      },
      {
        ask: T`Copy the best sentence of {{rag.answer.cites.0}} and {{rag.answer.cites.1}}, each tagged with its id.`,
        label: "Generate and cite",
        calc: T`evidence: [{{ev.0.id}}] {{ev.0.text}}
evidence: [{{ev.1.id}}] {{ev.1.text}}
{{rag.answer.text}}
cited: {{rag.answer.cites.0}}, {{rag.answer.cites.1}}`,
        why: "This toy writer copies the best-matching sentences and tags each with its chunk id; a real model writes its own words.",
      },
      {
        ask: T`Check the closed-book answer “{{rag.closed.text}}” and both answer sentences at threshold {{m.tau}}.`,
        label: "Check every claim against the chunks",
        formula: T`\text{support}=\dfrac{\text{words found in chunk}}{\text{words in sentence}}\qquad\text{supported if }\text{support}\ge\theta`,
        inWords: "a sentence's support is the share of its content words found in its best chunk; it is supported when that share reaches the threshold.",
        calc: T`$\theta$ = {{m.tau}}
sentence 1: {{gr.answer.0.found}} / {{gr.answer.0.total}} = {{f.rag.grounded.sentences.0.support}} in {{rag.grounded.sentences.0.chunk}}
sentence 2: {{gr.answer.1.found}} / {{gr.answer.1.total}} = {{f.rag.grounded.sentences.1.support}} in {{rag.grounded.sentences.1.chunk}}
{{rag.grounded.supportedCount}} of {{rag.grounded.scoredCount}} sentences reach the threshold
closed book: {{gr.closed.0.found}} / {{gr.closed.0.total}} = {{f.rag.closed.grounded.sentences.0.support}}, {{rag.closed.grounded.supportedCount}} of {{rag.closed.grounded.scoredCount}} supported`,
        why: "Sentences built from the retrieved chunks pass, but the answer written from memory alone stays below the threshold: it has no evidence.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "The collection holds {{docs}} documents of {{length}} words each." },
      { caption: "Each document is cut into {{count}} windows of {{size}} words, {{stride}} words apart, which makes {{total}} chunks." },
      { caption: "Every one of the {{total}} chunks becomes one vector." },
      { caption: "The vectors are stored with their chunk text, ready to search." },
      { caption: "A question arrives: {{question}}" },
      { caption: "The question is embedded with the same model, so it can be compared with the chunk vectors." },
      { caption: "Every chunk is scored and the top {{topK}} are kept: {{retrieved.0.id}} {{f.retrieved.0.score}}, {{retrieved.1.id}} {{f.retrieved.1.score}} and {{retrieved.2.id}} {{f.retrieved.2.score}}." },
      { caption: "The prompt joins the rule, the {{topK}} chunks and the question, {{rag.prompt.total}} tokens in all." },
      { caption: "The model writes from the context and cites {{rag.answer.cites.0}} and {{rag.answer.cites.1}}." },
      { caption: "{{rag.grounded.supportedCount}} of {{rag.grounded.scoredCount}} sentences reach the support threshold {{m.tau}}, so the answer is kept." },
    ],
  },
  check: [
    {
      q: "A policy changed last week and the assistant must use the new text. What does RAG do to make that work?",
      options: [
        "It retrains the model on the new policy so that its weights hold the change.",
        "It re-indexes the changed document so that retrieval can supply the new text.",
        "It pastes the whole policy library into every prompt so the model remembers it.",
        "It asks the model to search its own memory harder with a lower temperature.",
      ],
      answer: 1,
      why: [
        "Not correct: RAG does not retrain the model. The weights stay as they were and only the prompt changes.",
        "Correct: knowledge sits outside the model, so updating means re-indexing the changed document. The model then gets the new text as evidence at question time.",
        "Not correct: pasting everything is the long-context route, which costs more and does not scale. RAG puts only the top {{topK}} chunks into the prompt.",
        "Not correct: temperature changes how the model picks words, not what it knows. A policy that is not in the weights cannot be recalled.",
      ],
    },
    {
      q: "The chunks are embedded with one model and the question with another. What goes wrong?",
      options: [
        "Nothing, because cosine works for any two vectors of the same length.",
        "The index grows, because two models store more vectors for every chunk.",
        "The prompt grows, because the question vector adds tokens to the context.",
        "The scores say little, because each model places text in its own space.",
      ],
      answer: 3,
      why: [
        "Not correct: the same length is not enough. Each model has its own space, so one direction means different things in the two.",
        "Not correct: the index holds one vector per chunk whichever model made it. The problem is comparing the vectors, not storing them.",
        "Not correct: the question vector is only used to search. It never enters the prompt as tokens.",
        "Correct: embed chunks and questions with the same model, so that cosine compares vectors from one space.",
      ],
    },
    {
      q: "Chunks are {{size}} words with {{overlap}} words of overlap. How far apart do consecutive chunks start, and why?",
      options: [
        "{{stride}} words, the size minus the overlap, so each chunk adds that many new words.",
        "{{size}} words, the chunk size, because each chunk begins where the last one ended.",
        "{{overlap}} words, the overlap, because chunks are placed by how much they share.",
        "{{sizePlusOverlap}} words, the size plus the overlap, because the shared words count again.",
      ],
      answer: 0,
      why: [
        "Correct: the stride is the size minus the overlap, {{size}} − {{overlap}} = {{stride}}. The count then uses that step, with a ceiling for the short last chunk.",
        "Not correct: starting each chunk where the last ended leaves no overlap at all. With {{overlap}} words of overlap the next chunk starts earlier, {{stride}} words on.",
        "Not correct: the overlap is the part two neighbours share, not the step between their starts.",
        "Not correct: adding the shared words pushes chunks apart and leaves gaps. The overlap must be taken away from the step, not added.",
      ],
    },
    {
      q: "Retrieval returns an outdated policy chunk with the top score, and the answer repeats it with a citation. What does this show?",
      options: [
        "The model made the text up, because a cited answer can only be wrong when it is invented.",
        "The score failed, because a high score always means the chunk is the current policy.",
        "RAG can still be wrong when retrieval picks a bad chunk, so check versions and retrieval.",
        "The prompt was too long, because models tend to repeat whichever chunk comes first.",
      ],
      answer: 2,
      why: [
        "Not correct: the model copied what it was given. A citation proves where the text came from, not that the source is current.",
        "Not correct: a score measures similarity to the question, not whether a chunk is up to date. It is a signal, not proof.",
        "Correct: RAG reduces hallucination but does not remove it. Add version metadata, filter to the current version and measure retrieval.",
        "Not correct: the prompt held the top {{topK}} chunks and fitted the window. The failure is the chunk that was chosen, not the length.",
      ],
    },
    {
      q: "A document has {{input.words}} words. It is cut into chunks of {{input.size}} words with {{input.overlap}} words of overlap. How many chunks does it give?",
      compute: true,
      options: [
        "Divide the length by the chunk size",
        "Take the stride as the size minus twice the overlap",
        "Divide the length by the overlap",
        "Take the stride as the size minus the overlap, then one plus the ceiling of (length minus size) over the stride",
      ],
      answer: 3,
      why: [
        "Not correct: {{input.words}} / {{input.size}} = {{alt.lengthOverSize}} ignores the overlap and the short last chunk.",
        "Not correct: taking the overlap off twice gives a stride of {{alt.badStride}} and {{alt.overlapTwice}} chunks. The overlap is taken off once.",
        "Not correct: {{input.words}} / {{input.overlap}} = {{alt.lengthOverOverlap}} divides by the shared words, which says nothing about how far chunks advance.",
        "Correct: the stride is {{input.size}} − {{input.overlap}} = {{alt.stride}}, so the count is 1 + ceil(({{input.words}} − {{input.size}}) / {{alt.stride}}) = 1 + ceil({{f.alt.ratio}}) = 1 + {{alt.ceil}} = {{alt.count}}.",
      ],
    },
  ],
  exam: [
    {
      title: "Explain RAG and how it reduces hallucination",
      marks: 10,
      prompt: "Explain retrieval-augmented generation (RAG) and describe how it reduces hallucination. Support your answer with a worked example.",
      parts: [
        {
          ask: "Define RAG.",
          marks: 2,
          answer: "1 mark: RAG first retrieves the most relevant chunks from an external document collection. 1 mark: a language model then generates the answer conditioned on those chunks and cites them.",
        },
        {
          ask: "Give the formula.",
          marks: 2,
          answer: "1 mark: chunks are ranked by cosine similarity, cos(q, cᵢ) = q·cᵢ / (|q||cᵢ|). 1 mark: the answer is the language model applied to the instructions, the top-k chunks and the question.",
        },
        {
          ask: "Explain how it reduces hallucination.",
          marks: 3,
          answer: "1 mark: a model's knowledge is frozen at training time and can be old or missing, yet it still writes a fluent answer: a hallucination. 1 mark: RAG puts current, relevant evidence in the prompt, tells the model to answer only from it, cite chunk ids and say so when the evidence is missing; updating knowledge means re-indexing, not retraining. 1 mark: it does not remove hallucination: if retrieval returns the wrong chunk the answer is wrong, so measure retrieval with Recall@k, MRR and nDCG and answers with a groundedness check.",
        },
        {
          ask: "Give a worked example.",
          marks: 2,
          answer: "1 mark: question: How long do I have to request an assessment review? The retriever scores every chunk against the question and passes the top 3 to the prompt: the chunk with the review limit and the chunk with the request contents; the parking chunk is left out. 1 mark: the grounded answer states the 10 working days and cites its chunk [C17]; without retrieval a model might say 14 days from memory, with no source.",
        },
        {
          ask: "Conclude.",
          marks: 1,
          answer: "1 mark: RAG reduces hallucination by grounding answers in retrieved, citable evidence, but its quality is only as good as its retrieval.",
        },
      ],
    },
    {
      title: "Chunk count with overlap",
      marks: 5,
      prompt: "A document has 1,000 tokens. Chunks are 200 tokens with 50 tokens of overlap. Explain the chunk-size and overlap trade-off, then compute the numbers, and repeat with an overlap of 100.",
      parts: [
        {
          ask: "Explain the trade-off.",
          marks: 2,
          answer: "1 mark: large chunks keep context but retrieve less precisely and fill the prompt with irrelevant text; small chunks are precise but can split a fact. 1 mark: overlap preserves continuity across boundaries but creates duplicate evidence and a bigger index.",
        },
        {
          ask: "Stride and number of chunks for overlap 50.",
          marks: 2,
          answer: "1 mark: stride = 200 − 50 = 150. 1 mark: chunks = 1 + ceil((1000 − 200) / 150) = 1 + ceil(5.33) = 1 + 6 = 7.",
          check: {
            label: "Stride and number of chunks (2 numbers)",
            expectedKey: "exChunks",
            steps: ["The stride is the size minus the overlap: {{size}} − {{overlap}} = {{stride}}.", "Chunks = 1 + ceil(({{length}} − {{size}}) / {{stride}}) = {{count}}."],
          },
        },
        {
          ask: "Number of chunks for overlap 100.",
          marks: 1,
          answer: "1 mark: stride = 100, so chunks = 1 + ceil(800 / 100) = 9; more overlap gives more chunks, so a bigger index.",
          check: {
            label: "Number of chunks with the larger overlap (1 number)",
            expectedKey: "exChunksAlt",
            steps: ["The stride is {{size}} − {{overlapAlt}} = {{strideAlt}}.", "Chunks = 1 + ceil(({{length}} − {{size}}) / {{strideAlt}}) = {{countAlt}}."],
          },
        },
      ],
    },
    {
      title: "Design a RAG assistant for 300 course documents",
      marks: 10,
      prompt: "A school wants a question-answering assistant over 300 course documents (syllabi, assessment rules, FAQs, policy PDFs). Describe the chunking unit, metadata, search type, top-k, citations, missing-evidence behaviour, retrieval evaluation and stale-document detection. Assume each document has 1,000 words, chunks of 200 words and overlap 50.",
      parts: [
        {
          ask: "Chunking and metadata.",
          marks: 3,
          answer: "1 mark: chunk by section or paragraph, about 200 words with 50 words of overlap. 1 mark: a 1,000-word document gives 7 chunks, so 300 documents give 2,100 chunks. 1 mark: store document id, title, section, date or version, author and access level so results can be filtered and cited.",
          check: {
            label: "Chunks per document and in all (2 numbers)",
            expectedKey: "exCollection",
            steps: ["One document gives {{count}} chunks.", "Multiply by the {{docs}} documents."],
          },
        },
        {
          ask: "Retrieval design.",
          marks: 3,
          answer: "1 mark: use dense (embedding) search for meaning. 1 mark: add keyword search such as BM25 for exact terms such as course codes, then combine and rerank. 1 mark: start with a top-k of about 3 to 5 chunks and tune it on a test set.",
        },
        {
          ask: "Answering and safety.",
          marks: 2,
          answer: "1 mark: answer only from the chunks and cite chunk ids. 1 mark: say that the context is insufficient when nothing relevant is found.",
        },
        {
          ask: "Evaluation and upkeep.",
          marks: 2,
          answer: "1 mark: measure retrieval with Recall@k, MRR and nDCG on a set of test questions, and answers with a groundedness check. 1 mark: detect stale documents with modified dates or version metadata and re-index when they change.",
        },
      ],
    },
    {
      title: "Debug a RAG assistant",
      marks: 5,
      prompt: "A RAG assistant sometimes answers with an out-of-date policy. In a second case the right chunk is missing from the top 5. For each case name the stage that failed, a fix and one measurement.",
      parts: [
        {
          ask: "Out-of-date policy.",
          marks: 2,
          answer: "1 mark: the stage that failed is a stale index or conflicting versions. 1 mark: fix with version metadata, filtering to the current version and refreshing or deleting old vectors; check by listing the cited chunk's date.",
        },
        {
          ask: "Right chunk missing from the top 5.",
          marks: 3,
          answer: "1 mark: the stage that failed is retrieval recall, from bad chunking, an embedding mismatch or too small a k. 1 mark: fix with structure-aware chunks and overlap, hybrid search, query rewriting or a larger candidate pool with reranking. 1 mark: measure Recall@5 on a labelled question set before changing the generator.",
        },
      ],
    },
    {
      title: "Design a RAG pipeline with numbers",
      marks: 10,
      prompt: "A help desk indexes {{design.docs}} policy documents of {{design.length}} words each. Chunks are {{design.size}} words with {{design.overlap}} words of overlap. The model has a window of {{design.window}} tokens, of which {{design.reserve}} are kept for the answer. The rule takes {{design.system}} tokens and the question {{design.query}}. One token is one word.",
      parts: [
        {
          ask: "Explain why chunks overlap and what the overlap costs.",
          marks: 2,
          answer: "1 mark: overlap keeps a fact that straddles a chunk boundary whole in at least one chunk. 1 mark: the cost is duplicate text and a bigger index: {{design.total}} chunks here, against {{design.totalNoOverlap}} with no overlap.",
        },
        {
          ask: "Compute the number of chunks per document and in all.",
          marks: 2,
          answer: "1 mark: stride = {{design.size}} − {{design.overlap}} = {{design.stride}}, so chunks per document = 1 + ceil(({{design.length}} − {{design.size}}) / {{design.stride}}) = 1 + ceil({{f.design.ratio}}) = {{design.count}}. 1 mark: {{design.docs}} × {{design.count}} = {{design.total}} chunks.",
          check: {
            label: "Chunks per document and in all (2 numbers)",
            expectedKey: "exDesignChunks",
            steps: ["The stride is the size minus the overlap: {{design.stride}}.", "Chunks = 1 + ceil(({{design.length}} − {{design.size}}) / {{design.stride}}), then multiply by {{design.docs}}."],
          },
        },
        {
          ask: "Compute the largest number of chunks that fits in the prompt.",
          marks: 2,
          answer: "1 mark: room for chunks = {{design.window}} − {{design.system}} − {{design.query}} − {{design.reserve}} = {{design.room}} tokens. 1 mark: floor({{design.room}} / {{design.size}}) = floor({{f.design.fitRatio}}) = {{design.fit}} chunks.",
          check: {
            label: "Largest number of chunks that fits (1 number)",
            expectedKey: "exDesignFit",
            steps: ["Take the rule, the question and the reserve off the window.", "Divide what is left by the chunk size and round down."],
          },
        },
        {
          ask: "A top-k of {{design.k}} is chosen. Compute the prompt length and the tokens still free before the reserve.",
          marks: 2,
          answer: "1 mark: prompt = {{design.system}} + {{design.k}} × {{design.size}} + {{design.query}} = {{design.used}} tokens. 1 mark: the prompt may use {{design.window}} − {{design.reserve}} = {{design.budget}} tokens, so {{design.free}} are free and k = {{design.k}} fits.",
          check: {
            label: "Prompt length and free tokens (2 numbers)",
            expectedKey: "exDesignUsed",
            steps: ["Add the rule, the chunks and the question.", "Subtract that from the window minus the reserve."],
          },
        },
        {
          ask: "Say what to do if the prompt did not fit.",
          marks: 2,
          answer: "1 mark: lower k or the chunk size, or compress the chunks, rather than cutting the end of the prompt, which holds the question. 1 mark: rerank so that the few chunks kept are the best ones.",
        },
      ],
    },
    {
      title: "Diagnose a failing RAG assistant",
      marks: 10,
      prompt: "A RAG assistant for the course handbook answers “{{question}}” with a confident but wrong deadline. Write an essay that diagnoses the failure stage by stage: what you would inspect, what each finding would mean, how you would fix it and how you would check the fix.",
      parts: [
        {
          ask: "Name the stages that can fail and give one failure of each.",
          marks: 2,
          answer: "1 mark: the stages are chunking, retrieval, ranking and prompt building, generation, and the grounding check. 1 mark: one failure each, for example a split fact, the right chunk outside the top k, evidence cut off by the window, a model that ignores the context, a claim with no supporting chunk.",
        },
        {
          ask: "Explain how you would test retrieval first, and what you would change.",
          marks: 3,
          answer: "1 mark: list the retrieved chunks and their scores for the failing question; in the example the top {{topK}} are {{retrieved.0.id}}, {{retrieved.1.id}} and {{retrieved.2.id}}. 1 mark: if the chunk with the right deadline is missing from the top k, retrieval failed: fix it with structure-aware chunks, hybrid search or a larger candidate pool with a reranker. 1 mark: measure Recall@k on a labelled question set before and after the change.",
        },
        {
          ask: "Explain what to check if the right chunk was retrieved.",
          marks: 3,
          answer: "1 mark: read the final prompt: the chunk must be present, labelled and not cut off by the window. 1 mark: check the instruction forces answers from the context only, with citations and a way to say the context is insufficient. 1 mark: run the groundedness check: a sentence whose support is below the threshold shows the model wrote beyond its evidence.",
        },
        {
          ask: "Explain how to fix the fault and verify the fix.",
          marks: 2,
          answer: "1 mark: change one stage at a time and run the same test questions again. 1 mark: report retrieval, answer quality and grounding separately, so the stage that improved is clear.",
        },
      ],
    },
  ],
  trainer: {
    question: "Explain retrieval-augmented generation (RAG) and describe how it reduces hallucination. Support your answer with a worked example. (10 marks, about 18 minutes)",
    marks: 10,
    parts: [
      {
        name: "Definition",
        marks: 2,
        answer: "RAG retrieves the most relevant chunks from an external document collection, then a language model generates the answer conditioned on those chunks and cites them. It supplies evidence at inference time and does not retrain the model.",
        earn: "1 mark for retrieving from an external collection. 1 mark for generating from the retrieved text.",
      },
      {
        name: "Architecture and formula",
        marks: 2,
        answer: "Two pipelines: offline (documents, chunk, embed, index) and online (question, query embedding, retrieve top-k, prompt, generate). Chunks are ranked by cos(q, c) = q·c / (|q||c|).",
        earn: "1 mark for the two pipelines. 1 mark for cosine ranking.",
      },
      {
        name: "How it reduces hallucination",
        marks: 3,
        answer: "Model knowledge is frozen and can be stale or missing, and the model still writes a fluent answer. RAG puts relevant evidence in the prompt, instructs the model to answer only from it, cite chunk ids and abstain when evidence is missing, so claims can be checked.",
        earn: "1 mark for stale or missing knowledge. 1 mark for evidence with citations. 1 mark for abstention.",
      },
      {
        name: "Worked example",
        marks: 2,
        answer: "Question: How long do I have to request an assessment review? Every chunk is scored against the question and the top 3 go to the prompt: the chunk with the review limit and the chunk with the request contents, while the parking chunk is left out. The answer states the 10 working days and cites its chunk [C17]; a closed-book model might say 14 days from memory, with no source.",
        earn: "1 mark for the retrieval step with the chunks kept and left out. 1 mark for the cited answer against an unsupported one.",
      },
      {
        name: "Limit and conclusion",
        marks: 1,
        answer: "It reduces but does not remove hallucination: wrong or outdated retrieved chunks give wrong answers, so measure Recall@k, MRR, nDCG and groundedness.",
        earn: "1 mark for saying wrong or outdated chunks still give wrong answers.",
      },
    ],
    mistakes: [
      "Saying RAG retrains or fine-tunes the model. The weights do not change; only the prompt does.",
      "Claiming RAG removes hallucination. It reduces it; wrong or missing chunks still cause errors.",
      "Describing retrieval but not the generation step that cites the chunks.",
      "Forgetting to name the similarity measure (cosine) or what is compared (question vector against chunk vectors).",
      "No mention of how to check the system: Recall@k, MRR, nDCG for retrieval, groundedness for answers.",
    ],
  },
  data: {
    chunking: { length: 1000, size: 200, overlap: 50, overlapAlt: 100, docs: 300 },
    handbook: {
      question: "How long do I have to request an assessment review?",
      chunks: [
        { id: "C17", text: "Students may request a review within 10 working days of the result being released.", score: 0.91 },
        { id: "C08", text: "A review request must include the assessment identifier and a written rationale.", score: 0.79 },
        { id: "C31", text: "Assessment results are released through the student portal after approval.", score: 0.66 },
        { id: "C04", text: "Parking permits must be renewed annually.", score: 0.12 },
      ],
      topK: 3,
    },
    prompt: {
      system: "Answer only from the supplied context. If the answer is not supported, say that the context is insufficient.",
      question: "How long do I have to request an assessment review?",
    },
    flow: {
      boxes: ["Documents", "Chunker", "Embedding model", "Vector index", "Query embedding", "Retriever", "Prompt builder", "Generator", "Answer with citations"],
      steps: [
        { box: "Documents", packet: "300 documents", caption: "Offline: collect and normalise the source documents." },
        { box: "Chunker", packet: "7 chunks per 1,000-word document", caption: "Split into overlapping passages of 200 words with a 150-word stride." },
        { box: "Embedding model", packet: "chunk vectors, each 1 x 768", caption: "Each chunk becomes one vector." },
        { box: "Vector index", packet: "vectors + text + metadata", caption: "Store vectors with chunk text and metadata." },
        { box: "Query embedding", packet: "question vector 1 x 768", caption: "Online: embed the question with the same model." },
        { box: "Retriever", packet: "top-3 chunks with scores", caption: "Cosine against the index returns C17 0.91, C08 0.79, C31 0.66." },
        { box: "Prompt builder", packet: "rule + context [C08] [C17] + question", caption: "Instructions, labelled evidence and the question are assembled." },
        { box: "Generator", packet: "answer tokens", caption: "The language model writes an answer conditioned on the context." },
        { box: "Answer with citations", packet: "answer + [C17; C08]", caption: "Claims are linked to the chunks that support them." },
      ],
    },
    computed: {
      stride: "200 - 50 = 150",
      chunksPerDoc: "chunkCount(1000, 200, 50) = 7",
      chunksTotal: "300 * chunkCount(1000, 200, 50) = 2,100",
      chunksAlt: "chunkCount(1000, 200, 100) = 9",
      ranks: "rankOf([0.91, 0.79, 0.66, 0.12]) = [1, 2, 3, 4]",
    },
    // New site only. alt = Check compute input; budget = worked context budget (system and query come from the toy prompt); toyWindow = Intuition top-k panel; design = exam problem 5.
    examples: {
      alt: { words: 1200, size: 300, overlap: 50 },
      budget: { window: 1000, reserve: 200 },
      toyWindow: { window: 100, reserve: 30 },
      design: { docs: 500, length: 950, size: 300, overlap: 100, window: 3000, system: 100, query: 50, reserve: 500, k: 5 },
    },
  },
};
