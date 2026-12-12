# Syllabus map

Source: `notes/raw/NLP_KU_2026_Syallabus.pdf.txt` (5 pages). Coverage searches ran over `notes/raw/*.txt`. Exam evidence: `notes/exam-analysis.md`.
Slide-coverage claims come from keyword grep over extracted text, not a full read. Treat "covered" as "keyword present, verify in slide-index.md". Jpg/png files in `class_materials/` were not extracted and are not searched (see section 5.4).

## 1. Course facts (as stated)

| Item | Value |
|---|---|
| Institution | Kathmandu University, Department of Artificial Intelligence |
| Title / code | Natural Language Processing (NLP), AIAC 536 |
| Credit hours | 3 (45 Hours) |
| Course type | Elective |
| Program | MTech in AI |
| Total credit hours | 45 Hours |
| Units | 9 (hours in section 2 sum to 45) |
| Assessment split | NOT STATED in the syllabus. Only the sample exam is known: 50 marks, 90 min, attempt any 5 of 6 (see exam-analysis.md) |
| Textbooks | NOT STATED. The syllabus lists no textbook or reference list |
| Labs | "Practical Laboratory Components (Suggested)": Labs 1-9 (text processing; statistical NLP; word embeddings with t-SNE; LSTM/GRU sentiment and seq2seq; BERT fine-tuning and GPT generation; prompt engineering; RAG; multilingual NLP; evaluation and explainability) |
| Mini project | "Suggested": chatbot or QA, sentiment platform, RAG assistant, multilingual app, summarization, document classification |
| Frameworks named | PyTorch, Hugging Face Transformers, generative AI tools; spaCy and NLTK in Lab 1 |

Course description: classical NLP, statistical methods, neural networks, transformers and LLMs; emphasis on multilingual NLP, RAG, prompt engineering, responsible AI, foundation-model trends.

Nine objectives (abridged): linguistic foundations; classical/statistical/neural approaches; Python pipelines; transformers and foundation models; fine-tune and evaluate pretrained LMs; LLM, prompting and RAG apps; multilingual and low-resource incl. Nepali NLP; evaluate with metrics and interpretability; ethical, societal, environmental implications.

## 2. Units

| # | Title | Hours | Topics (verbatim) |
|---|---|---|---|
| 1 | Foundations of NLP and Linguistics | 5 | Introduction to NLP: history, evolution, and applications; NLP pipeline and text preprocessing; Morphology: tokenization, stemming, lemmatization; Syntax: POS tagging, constituency and dependency parsing; Semantics and pragmatics; Named Entity Recognition (NER) and Word Sense Disambiguation (WSD); Rule-based NLP systems and limitations |
| 2 | Statistical NLP and Text Representation | 5 | Statistical NLP fundamentals; N-grams and language modeling; TF-IDF and vector space models; Word embeddings: Word2Vec, GloVe, FastText; Similarity measures: cosine similarity and semantic similarity; Distributional semantics and limitations |
| 3 | Neural Networks for NLP | 5 | Introduction to deep learning for NLP; Feedforward neural networks; Recurrent Neural Networks (RNNs); Long Short-Term Memory (LSTM) and GRU networks; Sequence modeling and sequence-to-sequence learning; Encoder-decoder architectures; Backpropagation Through Time (BPTT) |
| 4 | Attention Mechanisms and Transformers | 6 | Limitations of recurrent architectures; Attention mechanisms; Self-attention and scaled dot-product attention; Transformer architecture; Multi-head attention; Positional encoding; Encoder-only, decoder-only, and encoder-decoder transformers; Computational advantages of transformers |
| 5 | Foundation Models and Large Language Models | 6 | Pretraining and fine-tuning paradigms; Masked language modeling and autoregressive modeling; BERT, RoBERTa, GPT, T5, and LLaMA architectures; Instruction tuning and alignment; Transfer learning in NLP; Emerging trends in foundation models |
| 6 | Generative AI, Prompt Engineering, and RAG | 6 | Fundamentals of Generative AI; Prompt engineering techniques (Zero-shot prompting; Few-shot prompting; Chain-of-thought prompting); In-context learning; Retrieval-Augmented Generation (RAG); Vector databases and semantic search; Hallucination and grounding in LLMs; LLM applications in knowledge-intensive tasks |
| 7 | NLP Applications and Multilingual NLP | 5 | Text classification and sentiment analysis; Question answering systems; Machine translation; Text summarization (extractive and abstractive); Dialogue systems and conversational AI; Multilingual transformers (mBERT, XLM-R); Cross-lingual transfer learning; Nepali and Indic language NLP case studies |
| 8 | Evaluation, Explainability, and Responsible AI | 4 | Evaluation metrics (Accuracy; Precision, Recall, F1-score; BLEU; ROUGE; Perplexity); Explainable NLP; Attention visualization; Feature attribution methods; Model robustness and debugging; Fairness and transparency |
| 9 | Ethics, Safety, and Emerging Trends | 3 | Ethical issues in NLP and Generative AI; Bias and fairness in language models; Privacy and data governance; AI safety and hallucination risks; Environmental impact of large-scale model training; Future directions (Multimodal LLMs; Agentic AI; AI assistants); Student project presentations |
| | **Total** | **45** | |

Ambiguities in the syllabus:
- The hour table (page 5) title for Unit 8 reads "Evaluation, Explainability & Responsible AI"; Unit 9 hours (3) include "Student project presentations", so Unit 9 content time is less than 3 h.
- Unit 8 lists "Fairness and transparency" and Unit 9 lists "Bias and fairness in language models": fairness appears twice.
- "Hallucination" appears in Unit 6 (grounding) and Unit 9 (safety risks).
- Perplexity sits in Unit 8 but depends on Unit 2 language modeling.
- Labs are marked "Suggested", so they are not examinable by themselves.

## 3. Weighting

Rule:
1. Base share of a unit = unit hours / 45.
2. Boost: units containing an exam-observed topic get x1.5 on their hours. Exam-observed topics (from exam-analysis.md): scaled dot-product attention, sinusoidal positional encoding, multi-head attention (Unit 4); LSTM gates (Unit 3); embeddings and cosine similarity (Unit 2); heatmaps (mapped to Unit 8 "Attention visualization"; heatmap itself is not a syllabus word, see 5.3). Boosted units: 2, 3, 4, 8. Boost is unit-level as specified, so every module carved from a boosted unit inherits x1.5.
3. Boosted hours = hours x factor. Normalise by the sum.

| Unit | Hours | Base share | Factor | Boosted hours | Weight |
|---|---|---|---|---|---|
| 1 | 5 | 0.1111 | 1.0 | 5.0 | 0.0909 |
| 2 | 5 | 0.1111 | 1.5 | 7.5 | 0.1364 |
| 3 | 5 | 0.1111 | 1.5 | 7.5 | 0.1364 |
| 4 | 6 | 0.1333 | 1.5 | 9.0 | 0.1636 |
| 5 | 6 | 0.1333 | 1.0 | 6.0 | 0.1091 |
| 6 | 6 | 0.1333 | 1.0 | 6.0 | 0.1091 |
| 7 | 5 | 0.1111 | 1.0 | 5.0 | 0.0909 |
| 8 | 4 | 0.0889 | 1.5 | 6.0 | 0.1091 |
| 9 | 3 | 0.0667 | 1.0 | 3.0 | 0.0545 |
| Sum | 45 | 1.0 | | 55.0 | 1.0000 |

### Module weights

Units that map to several modules are split by an hour allocation chosen here (judgement, not stated in the syllabus). Unit 7 has no module of its own, so its 5 h are spread over three modules. Allocation of unit hours to modules:

| Unit | Allocation (hours) |
|---|---|
| 1 | preprocessing 5 |
| 2 | embeddings 2.5, tfidf-ngrams 2.5 |
| 3 | lstm 5 |
| 4 | attention 6 |
| 5 | foundation-rag 6 |
| 6 | foundation-rag 6 |
| 7 | preprocessing 1 (Nepali/Indic tokenization), foundation-rag 2.5 (QA, classification, mBERT/XLM-R, dialogue), evaluation 1.5 (MT, summarization metrics) |
| 8 | evaluation 2, heatmaps 1.5, ethics 0.5 (fairness, transparency) |
| 9 | ethics 3 |

| Module | Raw hours | Boosted hours | Weight | problems_min = max(2, round(w x 30)) |
|---|---|---|---|---|
| attention | 6.0 | 9.00 | 0.1636 | 5 |
| lstm | 5.0 | 7.50 | 0.1364 | 4 |
| embeddings | 2.5 | 3.75 | 0.0682 | 2 |
| heatmaps | 1.5 | 2.25 | 0.0409 | 2 |
| tfidf-ngrams | 2.5 | 3.75 | 0.0682 | 2 |
| preprocessing | 6.0 | 6.00 | 0.1091 | 3 |
| evaluation | 3.5 | 4.50 | 0.0818 | 2 |
| foundation-rag | 14.5 | 14.50 | 0.2636 | 8 |
| ethics | 3.5 | 3.75 | 0.0682 | 2 |
| mock-exam | 0 | 0 | 0 (derived) | 2 by formula; see note |
| Total | 45 | 55.00 | 1.0000 | |

Notes for the builder:
- foundation-rag ranks first only because it absorbs three units (5, 6, part of 7). Its depth is spread over many small topics.
- Weight under-represents exam emphasis for single-topic modules: all six sample-exam questions came from attention (3), LSTM (1), embeddings (1), heatmaps (1). Heatmaps (0.0409) and embeddings (0.0682) are low by the rule. Consider a floor of one full worked problem each, which problems_min=2 already gives.
- mock-exam has no unit. Its 6 questions are sampled from the other modules with probability proportional to weight, with at least one question each from attention and LSTM to match the sample exam. `problems_min=2` is the formula result, not a cap.

## 4. Unit to module mapping

| Unit | Modules | Notes |
|---|---|---|
| 1 | preprocessing | Tokenization, stemming, lemmatization, POS (Viterbi/HMM), NER, WSD, parsing, rule-based limits |
| 2 | tfidf-ngrams, embeddings | N-grams, TF-IDF, vector space -> tfidf-ngrams; Word2Vec/GloVe/FastText, cosine, distributional semantics -> embeddings |
| 3 | lstm | RNN, LSTM, GRU, BPTT, seq2seq, encoder-decoder; feedforward intro |
| 4 | attention | Entire unit; encoder/decoder variants included |
| 5 | foundation-rag | MLM vs autoregressive, BERT/GPT/T5/LLaMA, fine-tuning, instruction tuning |
| 6 | foundation-rag | Prompting, RAG, vector DB, hallucination and grounding |
| 7 | foundation-rag, preprocessing, evaluation | No dedicated module. QA/classification/dialogue/mBERT -> foundation-rag; Nepali/Indic tokenization -> preprocessing; MT and summarization metrics -> evaluation |
| 8 | evaluation, heatmaps, tfidf-ngrams, ethics | Metrics (Accuracy, P/R/F1, BLEU, ROUGE) -> evaluation; perplexity -> evaluation content, also taught in tfidf-ngrams per PROMPT.md; attention visualization and explainability -> heatmaps; fairness and transparency -> ethics |
| 9 | ethics, foundation-rag | Ethics, bias, privacy, safety, environment -> ethics; multimodal/agentic/assistants "future directions" -> ethics module sub-section or foundation-rag emerging trends |
| (none) | mock-exam | Cross-module |

## 5. Coverage

Files abbreviated: `Transformer_20` = Transformer_Lecture_20_Slides (.pdf and .pptx both); `Emb_Fund` = Embeddings_Fundamentals of NLP.pdf; `Intro` = 1-Complete_NLP_Intro_Classic.pdf; `Classical` = 1_essentials_of_classical.pdf; `Classical1.1` = 1.1_essentials_of_classical_Nlp.pdf; `StatNLP` = 2_Statistical NLP Fundamentals.pdf; `WordEmb` = Word Embeddings in NLP.pdf; `RAG_notes` = RAG_Vector_Databases_Semantic_Search_Lecture_Notes.docx; `RAG_ppt` = RAG_Vector_Databases_Semantic_Search_Tutorial.pptx; `GenAI` = Generative_AI_Prompt_Engineering_Tutorial.pptx; `HF` = HuggingFace_TransferLearning_FineTuning_LoRA_Tutorial.pptx; `GPTGem` = Transformer_GPT_Gemini_Lecture_Presentation.pptx.

### 5.1 Topic coverage

| Unit | Topic | Slide files (keyword hits) | Status |
|---|---|---|---|
| 1 | History, evolution, applications | Intro, Classical, Emb_Fund | covered |
| 1 | NLP pipeline, preprocessing | Intro, Classical, StatNLP, 2_exercises | covered |
| 1 | Tokenization | Intro, Classical, StatNLP, Emb_Fund, WordEmb | covered |
| 1 | Stemming, lemmatization | Intro, Classical, Emb_Fund | covered |
| 1 | POS tagging | Intro, Classical, Classical1.1, Emb_Fund, Assignment_1 | covered |
| 1 | Constituency and dependency parsing | Intro, Classical, Emb_Fund (parsing) | covered |
| 1 | Semantics | Intro, Classical, Emb_Fund, many embedding files | covered |
| 1 | Pragmatics | no linguistics slide; "pragmat" appears only in BLEU files | **NO COVERAGE** |
| 1 | NER | Intro, Classical, Classical1.1, Emb_Fund, Assignment_1, Embedding_assignment | covered |
| 1 | WSD | Intro, Classical, Classical1.1, Emb_Fund, Embedding_assignment | covered |
| 1 | Rule-based systems and limitations | Intro, Classical, Classical1.1, Emb_Fund, StatNLP | covered |
| 2 | Statistical NLP fundamentals | StatNLP, 2_exercises | covered |
| 2 | N-grams, language modeling | N_gram.docx, StatNLP, Emb_Fund, WordEmb | covered |
| 2 | TF-IDF, vector space models | StatNLP, 2_exercises, Emb_Fund, WordEmb | covered |
| 2 | Word2Vec | WordtoVec.pptx, Complete_SGNS_Lecture_Slides.pptx, 2.1_word_embedding.pptx, Professional_Word_Embeddings_Lecture.pptx, WordEmb, Emb_Fund, Word EmbeddingTutorial_carlemelon.pdf | covered |
| 2 | GloVe | Professional_Word_Embeddings_Lecture, WordEmb, Emb_Fund, StatNLP | covered (lighter) |
| 2 | FastText | Professional_Word_Embeddings_Lecture, WordEmb, Emb_Fund, StatNLP | covered (lighter) |
| 2 | Cosine and semantic similarity | 2.1_word_embedding, StatNLP, 2_exercises, Professional_Word_Embeddings_Lecture, WordEmb, Word EmbeddingTutorial_carlemelon, RAG files | covered |
| 2 | Distributional semantics and limits | Limitation_of_distributional_semantics.pdf, Compositionality_Distributional_Semantics.pptx, Professional_Word_Embeddings_Lecture, StatNLP | covered |
| 3 | Deep learning for NLP intro, feedforward | Intro_to_Neural_Networks_for_NLP_and_RNNs_1.pptx, RNN_SUPP_01 | covered |
| 3 | RNNs | Intro_to_Neural_Networks_for_NLP_and_RNNs_1, RNN_SUPP_01/02/03, LSTM.pptx, Emb_Fund | covered |
| 3 | LSTM, GRU | LSTM.pptx, LSTM Extended.pptx, Understanding LSTM Networks.pdf, RNN_SUPP_01/02, Intro_to_Neural_Networks_for_NLP_and_RNNs_1 | covered (strong) |
| 3 | Seq2seq, encoder-decoder | LSTM Extended.pptx, Emb_Fund, transformer.pdf, GPTGem, Transformer_20 | covered |
| 3 | BPTT | Intro_to_Neural_Networks_for_NLP_and_RNNs_1, RNN_SUPP_01/02, Emb_Fund | covered |
| 4 | Limitations of recurrent architectures | Transformer_20, LSTM.pptx (vanishing gradient), RNN_SUPP files | covered |
| 4 | Attention, self-attention | Transformer_20, transformer.pdf, GPTGem, HF | covered |
| 4 | Scaled dot-product | Transformer_20 (pdf and pptx) only | covered (single source) |
| 4 | Transformer architecture | Transformer_20, transformer.pdf, GPTGem; also images Trasnformer_visual_intution.png, FFN Dimension 8_ Visual Transformer Guide.png (not extracted) | covered |
| 4 | Multi-head attention | Transformer_20, transformer.pdf, GPTGem | covered |
| 4 | Positional encoding | Transformer_20 only | covered (single source) |
| 4 | Encoder-only / decoder-only / enc-dec | Transformer_20, GPTGem | covered |
| 4 | Computational advantages | Transformer_20, transformer.pdf | covered |
| 5 | Pretraining and fine-tuning | HF, BERT_Overview_Presentation, GPTGem, transformer.pdf, Intro | covered |
| 5 | MLM and autoregressive | BERT_Overview_Presentation, Transformer_20.pptx | covered |
| 5 | BERT | BERT_Overview_Presentation (only 379 chars extracted), HF, Transformer_20, transformer.pdf | covered (thin) |
| 5 | GPT, T5, LLaMA | Transformer_20, GPTGem (GPT), Intro/Emb_Fund/Classical (T5 mentions) | covered (check depth) |
| 5 | RoBERTa | no hits | **NO COVERAGE** |
| 5 | Instruction tuning | HF | covered (single source) |
| 5 | Alignment | Transformer_20 (alignment appears; "learned alignments" in attention sense may be a false hit), RAG_notes; no RLHF hits | **WEAK / likely NO COVERAGE** for model alignment |
| 5 | Transfer learning | HF | covered |
| 5 | Emerging trends | GPTGem, Transformer_20 (Mixture/MoE, multimodal), Agentic files | covered |
| 6 | Fundamentals of GenAI | GenAI | covered |
| 6 | Zero-shot, few-shot, chain-of-thought, in-context learning | GenAI (all four); few-shot also GPTGem; CoT also Agentic_AI_Lecture_Presentation | covered |
| 6 | RAG | RAG_ppt, RAG_notes, RAG_Retrieval_Metrics_Recall_Precision_MRR_nDCG.pptx, Agentic files | covered (strong) |
| 6 | Vector databases, semantic search | RAG_ppt, RAG_notes, Emb_Fund | covered |
| 6 | Hallucination and grounding | "grounding" in RAG_ppt, RAG_notes, GenAI, Agentic files; zero hits for "hallucin" in extracted text. Image `AI_Hallunication.jpg` exists but was not extracted | **PARTIAL** (grounding yes; hallucination only in an unextracted image) |
| 6 | LLM apps in knowledge-intensive tasks | RAG_ppt, RAG_notes, Agentic files | covered |
| 7 | Text classification, sentiment | Intro, Classical, Emb_Fund, GenAI, HF, RNN_SUPP_01/02, WordEmb | covered |
| 7 | Question answering | Classical, Classical1.1, StatNLP, RAG files, Emb_Fund; image `question_answer.jpg` | covered |
| 7 | Machine translation | Intro, Classical, StatNLP, BLEU files, LSTM Extended, Transformer_20 | covered |
| 7 | Summarization | Intro, Classical, GenAI, Agentic, LSTM Extended, N_gram | covered (mentions; check depth) |
| 7 | Dialogue, conversational AI | Intro, Classical, StatNLP, Agentic files, LSTM Extended, RAG_ppt | covered (mentions) |
| 7 | mBERT, XLM-R | no hits | **NO COVERAGE** |
| 7 | Cross-lingual transfer | no hits | **NO COVERAGE** |
| 7 | Nepali and Indic case studies | Nepali/Devanagari strings appear in StatNLP, Emb_Fund, BLEU_Score_Detailed_Tutorial.docx, Transformer_20.pptx, Word EmbeddingTutorial_carlemelon (incidental examples, not case studies) | **PARTIAL / no dedicated case study** |
| 8 | Accuracy | Classical, Classical1.1, Emb_Fund, LSTM Extended, RAG_notes (passing mentions) | weak |
| 8 | Precision, Recall, F1 | RAG_Retrieval_Metrics_Recall_Precision_MRR_nDCG.pptx, RAG_notes, RAG_ppt (retrieval metrics); BLEU files (n-gram precision); no confusion-matrix content | partial (retrieval-flavoured, not classification) |
| 8 | BLEU | BLEU_Complete_Tutorial.pptx, BLEU_Score_Detailed_Tutorial.docx | covered (strong) |
| 8 | ROUGE | no hits | **NO COVERAGE** |
| 8 | Perplexity | no hits for "perplex" in any file | **NO COVERAGE** |
| 8 | Explainable NLP | Emb_Fund, GenAI (stray hits) | weak, **likely NO COVERAGE** |
| 8 | Attention visualization | attention content in Transformer_20; no "heatmap" or attention-map visualization text | **NO COVERAGE** as visualization |
| 8 | Feature attribution | no real hits (matches are incidental word "attribution") | **NO COVERAGE** |
| 8 | Robustness and debugging | "robust" in RAG files only | **NO COVERAGE** for NLP model robustness |
| 8 | Fairness and transparency | no "fairness" hits; "transparen" incidental | **NO COVERAGE** in text; image `bias.jpg` unextracted |
| 9 | Ethical issues | zero text hits for "ethic"; images `Ethical_usecase.jpg`, `AI_SAFE_USe.jpg`, `Organization_approved_.jpg`, `Key_risk.jpg` exist, not extracted | **NO COVERAGE in text** (images may cover) |
| 9 | Bias and fairness in LMs | images `bias.jpg`, `misInformation.jpg`; text hits are the statistical sense of bias | **NO COVERAGE in text** |
| 9 | Privacy and data governance | `Data_leakage_risk.jpg`, `protecting_Data.jpg` (not extracted); text hits RAG_ppt, Transformer_20 are passing | **NO COVERAGE in text** |
| 9 | AI safety, hallucination risks | `AI_Hallunication.jpg`, `AI_SAFE_USe.jpg` (not extracted); "safety" in Agentic and GPTGem passing | **NO COVERAGE in text** |
| 9 | Environmental impact | no hits | **NO COVERAGE** |
| 9 | Multimodal LLMs | Emb_Fund, HF, GPTGem, Transformer_20 (mentions) | covered (brief) |
| 9 | Agentic AI | Agentic_AI_Lecture_Presentation.pptx, Agentic_AI_Tutorial_Lecture_Notes.docx, image agentic_AI.jpg | covered (strong) |
| 9 | AI assistants | Agentic files, RAG files | covered (brief) |
| 9 | Student project presentations | not a teachable topic | n/a |

### 5.2 Syllabus topics with NO slide coverage (flagged)

Counted as no extracted-text coverage:
1. Pragmatics (Unit 1)
2. RoBERTa (Unit 5)
3. Alignment (RLHF and the like) (Unit 5), weak/likely none
4. Hallucination as a concept (Unit 6; image only)
5. mBERT, XLM-R (Unit 7)
6. Cross-lingual transfer learning (Unit 7)
7. Nepali and Indic case studies (Unit 7), only incidental strings
8. ROUGE (Unit 8)
9. Perplexity (Unit 8)
10. Explainable NLP (Unit 8)
11. Attention visualization / heatmaps (Unit 8)
12. Feature attribution methods (Unit 8)
13. Model robustness and debugging (Unit 8)
14. Fairness and transparency (Unit 8)
15. Ethical issues in NLP and GenAI (Unit 9; images only)
16. Bias and fairness in language models (Unit 9; images only)
17. Privacy and data governance (Unit 9; images only)
18. AI safety and hallucination risks (Unit 9; images only)
19. Environmental impact of large-scale training (Unit 9)

Total flagged: 19 (of which 5 may be partly covered by unextracted images: items 4, 15-18; item 3 and 7 are partial). Modules that must write "not covered in slides" with textbook-level content from general knowledge: ethics (entire), heatmaps (as visualization), evaluation (ROUGE, perplexity; P/R/F1 for classification), foundation-rag (RoBERTa, alignment, mBERT/XLM-R), preprocessing (pragmatics, Nepali case).

### 5.3 Heatmap note

"Heatmap" is not a word in the syllabus. The exam asked for it (Q6). Closest syllabus items: "Attention visualization" and "Explainable NLP" (Unit 8), plus embedding visualization (Lab 3, t-SNE) and Lab 9 "Attention visualization and error analysis". No extracted slide contains the word.

### 5.4 Slide topics outside the syllabus

- Agentic AI depth: Agentic_AI_Lecture_Presentation.pptx and Agentic_AI_Tutorial_Lecture_Notes.docx go beyond the one-line "Agentic AI" future-direction bullet (Unit 9).
- RAG retrieval metrics Recall@K, MRR, nDCG (RAG_Retrieval_Metrics_Recall_Precision_MRR_nDCG.pptx): not in Unit 8's metric list.
- Hybrid/lexical search (BM25) and ANN indexing (HNSW/FAISS) in RAG_notes and RAG_ppt: beyond "vector databases and semantic search" wording but inside its spirit.
- LoRA and PEFT (HF deck): not named in Unit 5, closest is "Pretraining and fine-tuning paradigms".
- Gemini and Mixture-of-Experts (GPTGem, Transformer_20): beyond named architectures (BERT, RoBERTa, GPT, T5, LLaMA).
- BPE/WordPiece/SentencePiece (Emb_Fund): subword tokenization is within "tokenization" but not named.
- Viterbi/HMM POS tagging (Classical1.1, Emb_Fund): within POS tagging but not named.
- Assignments and exercises (Assignment_1.pdf, Embedding_assignment.pdf, 2_exercises.pdf): tasks, not syllabus topics.
- RNN_SUPP_03_Advance_Code.pdf: implementation code (numpy RNN/LSTM), supports Unit 3 but is lab-level.
- Gradient clipping, dropout and regularisation (HF, transformer.pdf, Emb_Fund): training details not named in the syllabus.
- Images in class_materials (hallucination, bias, privacy, safe use, misinformation, ethical use case): cover Unit 9 themes though not extracted; they are the likely source for ethics coverage.

## 6. Machine-readable weights

`hours` is raw allocated hours (sum 45, mock-exam 0). `weight` normalised, sums to 1.

```json
[
  {"module": "attention", "units": [4], "hours": 6, "weight": 0.1636, "problems_min": 5},
  {"module": "lstm", "units": [3], "hours": 5, "weight": 0.1364, "problems_min": 4},
  {"module": "embeddings", "units": [2], "hours": 2.5, "weight": 0.0682, "problems_min": 2},
  {"module": "heatmaps", "units": [8], "hours": 1.5, "weight": 0.0409, "problems_min": 2},
  {"module": "tfidf-ngrams", "units": [2, 8], "hours": 2.5, "weight": 0.0682, "problems_min": 2},
  {"module": "preprocessing", "units": [1, 7], "hours": 6, "weight": 0.1091, "problems_min": 3},
  {"module": "evaluation", "units": [7, 8], "hours": 3.5, "weight": 0.0818, "problems_min": 2},
  {"module": "foundation-rag", "units": [5, 6, 7], "hours": 14.5, "weight": 0.2636, "problems_min": 8},
  {"module": "ethics", "units": [8, 9], "hours": 3.5, "weight": 0.0682, "problems_min": 2},
  {"module": "mock-exam", "units": [], "hours": 0, "weight": 0, "problems_min": 2}
]
```
