// 1.1.1 What NLP is: one timeline figure.
import { mountSubject, theoryPart } from "../units/u1/kit.js";
import { timelineFigure } from "../units/u1/figures/timeline.js";
import { subject } from "../units/u1/text/u1-1-1.js";

export const css = true;

export function mount(root, ctx) {
  mountSubject(root, ctx, subject, "NLP lets computers read, interpret and generate human language. Four eras of method, one hard problem: choosing one meaning from many.", [theoryPart(subject, timelineFigure)]);
}
