#!/usr/bin/env node

// cli/observed-by.mjs
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

// src/words.mjs
var list = (text) => text.trim().split(/\s*,\s*/);
var WORK = list(`
  acknowledge, administer, allocate, announce, appoint, approve, arrange, assess, assign, assist, attend, audit, bring,
  call, carry, check, choose, clean, clear, close, collect, comply, conduct, confirm, consider, contact, convene, cook,
  coordinate, count, cover, create, decide, deliver, deposit, direct, disclose, discuss, elect, empty, encourage, enforce,
  ensure, explain, facilitate, feed, file, follow, forward, foster, give, hear, help, inform, inspect, investigate, issue, keep, label, launder,
  lead, lock, maintain, make, manage, meet, merge, monitor, nominate, notify, offer, open, organise, organize, oversee,
  pay, pick, post, prepare, present, process, promote, protect, provide, publish, put, ratify, read, receive, record, refund,
  register, release, remove, repair, replace, reply, report, respect, respond, return, review, run, save, secure, select,
  send, serve, set, share, show, sign, state, store, submit, supervise, supply, support, switch, take, tell, test, tidy,
  train, turn, update, upload, verify, vote, wash, watch, water, write`);
var ORDER = [...WORK, ...list(`
  add, advise, agree, allow, apply, arrive, ask, assume, attach, attempt, avoid, be, become, book, borrow, buy, cancel, consult,
  contribute, cooperate, damage, deface, delete, demonstrate, destroy, dispose, do, draw, drive, engage, enter, escalate, establish,
  exceed, exclude, exercise, fill, find, fix, get, go, hand, handle, hang, hold, identify, implement, include, introduce, invite,
  join, knock, leave, lend, limit, link, listen, litter, live, load, log, look, mark, mind, move, obey, obtain, park,
  participate, pass, perform, permit, place, plant, play, please, prevent, prove, publicise, raise, recycle, reduce,
  refer, refrain, refuse, remain, rent, request, ring, rinse, scan, schedule, seek, sell, separate, shut, sit, smoke,
  sort, speak, stack, stay, step, stick, stop, sublet, suggest, surrender, swap, sweep, talk, throw, touch, treat, try,
  undertake, unlock, unplug, use, wait, walk, warn, wear, welcome, wipe, work`)];
var WE_NOT = list("apply, be, become, create, encourage, exercise, find, foster, get, go, hold, identify, live, look, please, promote, remain, suggest, support, use, welcome, work");
var PEOPLE = list(`
  administrators, admins, applicants, attendees, authors, borrowers, buyers, candidates, caretakers, chairs, cleaners,
  coaches, committees, companies, contributors, cooks, coordinators, councillors, councils, customers, developers,
  directors, drivers, editors, employees, facilitators, gardeners, guests, helpers, holders, hosts, judges, landlords,
  leads, lenders, maintainers, managers, members, mentors, moderators, neighbors, neighbours, officers, operators,
  organisers, organizers, owners, parents, participants, partners, players, providers, pupils, representatives,
  residents, reviewers, schools, sellers, signatories, speakers, sponsors, staff, stewards, students, suppliers,
  teachers, teams, tenants, trainers, trustees, users, visitors, volunteers, workers`);
var ROLES = list(`
  association, board, body, chair, charity, club, committee, company, council, director, group, host, landlord, manager,
  member, officer, organiser, owner, panel, person, secretary, service, staff, steward, supplier, team, tenant, treasurer,
  trustee, volunteer`);
var RECIPIENTS = list(`
  applicant, borrower, buyer, candidate, citizen, client, colleague, contributor, customer, employee, guest, housemate,
  member, neighbor, neighbour, newcomer, parent, participant, passenger, player, pupil, reader, resident, student,
  supplier, tenant, user, visitor, volunteer, worker`);
var THINGS = list(`
  account, act, action, activity, agreement, app, appeal, area, article, assessment, backup, booking, breakage, building, call, change,
  chapter, claim, clause, communication, complaint, concern, contract, data, date, day, decision, dish, disposal, document, door,
  equipment, explosion, fee, filming, form, framework, garden, gate, guide, hall, history, holiday, hour, information, instance,
  intention, issue, item, key, law, leave, letter, list, log, machine, material, measure, meeting, minute, money, month, name, nomination, observation, page,
  paragraph, payment, photography, plan, policy, premises, price, process, project, proposal, rate, record, registration, regulation, removal, rent, report, request,
  resignation, responsibility, result, room, rule, section, speed, stay, step, system, table, threshold, time, tool, treaty, use, voice, vote, website, week,
  work, year`);
var DONE = list(`
  announced, appointed, approved, assessed, audited, carried out, checked, cleaned, closed, collected, completed,
  conducted, counted, deleted, delivered, deposited, destroyed, displayed, disclosed, done, elected, encrypted,
  evaluated, filed, given, handled, held, informed, inspected, issued, kept, listed, locked, logged, maintained, managed,
  monitored, notified, organised, organized, paid, posted, prepared, provided, published, ratified, received, recorded,
  refunded, registered, removed, repaired, replaced, reported, returned, reviewed, run by, selected, sent, shared, shown,
  signed, stored, tested, told, trained, treated, updated, verified`);
var NOT_OK = list("allowed, permitted, tolerated, accepted, acceptable");
var BANNED = list("banned, forbidden, prohibited");
var NECESSARY = list("mandatory, compulsory, obligatory, required");
var UNWANTED = list("unacceptable, prohibited, forbidden, banned, inappropriate, disallowed, unwanted, unwelcome");
var CONDUCT = list(`
  behavior, behaviors, behaviour, behaviours, conduct, action, actions, activity, activities, use, uses, content,
  language, practice, practices, comments`);
var VAGUE = list(`
  reasonable, reasonably, appropriate, appropriately, promptly, prompt, promptness, timely, adequate, adequately,
  sufficient, sufficiently, as necessary, as needed, as appropriate, as soon as possible, as soon as reasonably possible,
  as soon as practicable, as soon as we can, as soon as they can, as soon as you can, in due course, in good time, soon,
  when there is time, when possible, if possible, normally, usually, as far as possible, where possible,
  where appropriate, regular, regularly, significant, best efforts, robust, generally, good order, good working order,
  good condition, good working condition, proportionate, properly, excessive, excessively, considerate, considerately`);
var HARM = list(`
  abuse, abusive, assault, bullying, doxing, doxxing, grooming, harass, harasses, harassing, harassment, hate speech,
  homophobic, incitement, intimidate, intimidating, intimidation, misgendering, physical threats, racist, safeguarding,
  self-harm, sexist, sexual, sexualised, sexualized, stalking, threats of violence, transphobic, violence, violent,
  violent threats`);

// src/text.mjs
var ABBREVIATIONS = /(?:\b(?:e\.g|i\.e|etc|cf|vs|no|nos|art|arts|sec|para|paras|ch|p|pp|mr|mrs|ms|dr|prof|st|ltd|inc|co|dept|approx|u\.s|u\.k|u\.n|c\.f\.r|a\.m|p\.m)|\b[A-Z])\.$/i;
var TAG = /<\/?(?:a|abbr|address|article|aside|b|big|blockquote|body|br|button|caption|center|cite|code|col|colgroup|dd|del|details|dfn|div|dl|dt|em|embed|fieldset|figcaption|figure|font|footer|form|h[1-6]|head|header|hr|html|i|iframe|img|input|ins|kbd|label|legend|li|link|main|mark|meta|nav|noscript|object|ol|option|p|path|picture|pre|q|s|samp|script|section|select|small|source|span|strike|strong|style|sub|summary|sup|svg|table|tbody|td|template|textarea|tfoot|th|thead|title|tr|tt|u|ul|var|video|wbr|o:p)(?:\s+[\w:.-]+\s*=\s*(?:"[^"<]{0,2000}"|'[^'<]{0,2000}'|[^\s<>"']{1,500})|\s+(?:open|hidden|disabled|checked|controls|nowrap|reversed|defer|async))*\s*\/?>/gi;
function clean(text) {
  return text.replace(/<!--[\s\S]*?-->/g, " ").replace(/!\[([^\]]{0,500})\]\([^)]{0,2000}\)/g, " ").replace(/\[([^\]]{1,500})\]\([^)]{0,2000}\)/g, "$1").replace(/<((?:https?:\/\/|mailto:)[^>]+)>/g, "$1").replace(TAG, " ").replace(/(\*\*|__)(.+?)\1/g, "$2").replace(/(^|[\s(“"'])[*_](\S(?:.*?\S)?)[*_](?=[\s).,;:!?”"']|$)/g, "$1$2").replace(/[*`]+/g, "").replace(/\s+/g, " ").trim();
}
function sentences(text) {
  const out = [];
  let start = 0;
  const re2 = /[.!?]+[”"’')\]]*(?=\s|$)|(?<=[a-z]{3})[.!?](?=[A-Z][a-z]* [a-z])/g;
  let m;
  while (m = re2.exec(text)) {
    const end2 = m.index + m[0].length;
    const before = text.slice(start, m.index + 1);
    const next = text.slice(end2).trimStart();
    if (m[0][0] === "." && ABBREVIATIONS.test(before) && !/\d ?h\.$/.test(before)) continue;
    if (next && /^[a-z]/.test(next)) continue;
    if (/^\d/.test(next) && /\b(?:jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec)\.$/i.test(before)) continue;
    const s = text.slice(start, end2).trim();
    if (s) out.push(s);
    start = end2;
  }
  const rest = text.slice(start).trim();
  if (rest) out.push(rest);
  return out;
}
var LIST = /^\s*(?:[-*+•▪●–]|\(?[a-z]\)|[a-z]\.|\(?[ivx]{1,4}\)|\(?\d{1,3}\)|\d{1,3}(?:\.\d+)*\.?)\s+(?=\S)/;
var ROMAN = /^\s*[IVX]{1,5}[.)]\s+(?=\S)/;
var HEADING_NUMBER = /^\s*(?:\d{1,3}(?:\.\d+)*[.)]?|[IVX]{1,5}[.)]|(?:Article|Section|Rule|Part|Clause)\s+\d+[.:]?)\s+/i;
var DUTY_WORD = /\b(?:must|shall|may|will|should|not|no|never|agrees?|required|responsible|only)\b/i;
function brokenAtWidth(lines) {
  const special = /^(?:#|\||>|```|~~~)/, found = [];
  for (let i = 1; i < lines.length; i++) {
    const a = lines[i - 1].trimEnd(), b = lines[i].trim();
    if (a.trim() && /^[a-z(\d]/.test(b) && !LIST.test(lines[i]) && !special.test(a.trim())) found.push(a.length);
  }
  if (!found.length) return false;
  found.sort((x, y) => x - y);
  const width = found[Math.ceil((found.length - 1) * 0.9)];
  return width >= 45 && width <= 130 && found.filter((n) => n >= 0.75 * width).length / found.length >= 0.7;
}
var FIRST_VERB = new RegExp(`^(?:${ORDER.map((w) => w.replace(/ /g, "\\s")).join("|")})\\b`, "i");
var titleBetween = (line, next) => /^[A-Z“"]/.test(line) && line.split(/\s+/).length <= 8 && !/[.:;,!?]$/.test(line) && !DUTY_WORD.test(line) && !FIRST_VERB.test(line) && (/:$/.test(next) || next.split(/\s+/).length > 8);
function looksLikeHeading(line, prevBlank, nextLines, before = "") {
  const t = clean(line).replace(HEADING_NUMBER, "");
  const bare2 = t.replace(/\s*\([^)]*\)\s*$/, "");
  if (prevBlank && bare2 === bare2.toUpperCase() && (bare2.match(new RegExp("\\p{Lu}", "gu")) || []).length > 3 && bare2.split(/\s+/).length <= 9 && !/[.;,]$/.test(bare2)) return true;
  const words2 = t.split(/\s+/).length;
  if (t && prevBlank && !nextLines[0]?.trim() && words2 <= 10 && /^(?:[A-Z][^:]{1,40}: ?)?(?:what|how|why|who|when|where)\b/i.test(t) && /^[A-Z]/.test(t) && !/[.:;,!]$/.test(t)) return true;
  if (!t || !prevBlank || DUTY_WORD.test(t)) return false;
  const following = nextLines.find((l) => l.trim()) || "";
  if (HEADING_NUMBER.test(line)) {
    if (/[:;,!?]$/.test(t) || HEADING_NUMBER.test(following) || HEADING_NUMBER.test(before)) return false;
    return words2 <= 8 && !/\.$/.test(t) ? true : words2 <= 40 && !nextLines[0]?.trim() && following.length > t.length;
  }
  return words2 <= 8 && !/[.:;,!?]$/.test(t) && /^[A-Z“"*#]/.test(line.trim());
}
function blocks(source, { all = false } = {}) {
  const text = source.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").replace(/<!--[\s\S]*?-->/g, (c) => c.replace(/[^\n]/g, " "));
  const lines = text.split("\n");
  const out = [];
  let section = "";
  let para = null;
  let lead = null;
  let fence = false;
  const loose = !brokenAtWidth(lines);
  let plainList = false;
  const close = () => {
    if (!para) return;
    const t = clean(para.lines.join(" "));
    if (t) {
      out.push({ type: "text", text: t, line: para.line, raw: para.lines, section, lead: null });
      if (!OBSERVED.test(t)) lead = /:$/.test(t) ? { text: t, line: para.line } : null;
    }
    para = null;
  };
  const aside = (t, line, type = "aside") => {
    if (all && clean(t)) out.push({ type, text: clean(t), line, section, lead: null });
  };
  const item = (t, line, mark = "") => {
    const c = clean(t);
    if (!c) return;
    const own = /:$/.test(c);
    out.push({ type: "item", text: c, line, mark, section, lead: lead && !own ? lead.text : null });
    if (own) lead = { text: c, line };
  };
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const line = i + 1;
    const t = raw.trim();
    if (/^(```|~~~)/.test(t)) {
      close();
      fence = !fence;
      continue;
    }
    if (fence) {
      aside(t, line);
      continue;
    }
    if (!t) {
      close();
      if (plainList) {
        plainList = false;
        lead = null;
      }
      continue;
    }
    if (/^([-*_]\s*){3,}$/.test(t)) {
      close();
      lead = null;
      continue;
    }
    if (/^>/.test(t)) {
      close();
      aside(t.replace(/^>+\s*/, ""), line);
      continue;
    }
    const md = t.match(/^(#{1,6})\s+(.*)$/);
    if (md) {
      close();
      section = clean(md[2]);
      lead = null;
      out.push({ type: "heading", level: md[1].length, text: section, line, section });
      continue;
    }
    if (/^\|/.test(t)) {
      close();
      if (/^\|[\s:|-]+\|?$/.test(t)) continue;
      const header = /^\|[\s:|-]+\|?$/.test((lines[i + 1] || "").trim());
      if (header) aside(t.replace(/^\||\|$/g, "").replace(/\|/g, " · "), line);
      else for (const cell2 of t.replace(/^\||\|$/g, "").split("|")) {
        const c = clean(cell2);
        if (c) out.push({ type: "cell", text: c, line, section, lead: null });
      }
      continue;
    }
    const prevBlank = i === 0 || !lines[i - 1].trim();
    const next = (lines[i + 1] || "").trim();
    const isList = LIST.test(raw) || ROMAN.test(raw) && !!(lead || para && /:$/.test(clean(para.lines.join(" "))));
    if (!para && !OBSERVED.test(clean(t)) && (looksLikeHeading(raw, prevBlank, lines.slice(i + 1, i + 6), lines.slice(0, i).reverse().find((l) => l.trim())) || loose && !prevBlank && !isList && titleBetween(t, next)) && !(isList && /^\s*(?:[-*+•]|\(?[a-z][.)])\s/.test(raw))) {
      section = clean(raw);
      lead = null;
      plainList = false;
      out.push({ type: "heading", level: 2, text: section, line, section });
      continue;
    }
    if (loose && !para && !isList && lead && !lead.marked && !/:$/.test(clean(t)) && !OBSERVED.test(clean(t)) && (plainList || next || !prevBlank)) {
      item(t, line);
      plainList = true;
      continue;
    }
    if (para && /:$/.test(clean(para.lines.join(" "))) && !isList) {
      close();
      item(t, line);
      while ((lines[i + 1] || "").trim() && !LIST.test(lines[i + 1]) && !/^#/.test(lines[i + 1].trim())) {
        i++;
        item(lines[i].trim(), i + 1);
      }
      lead = null;
      continue;
    }
    if (isList) {
      close();
      const mark = (raw.match(LIST) || raw.match(ROMAN))[0].trim();
      let body = raw.replace(LIST, "").replace(ROMAN, "");
      const at = line;
      const goesOn = (l) => l.trim() && !LIST.test(l) && !/^(#|\||>|```)/.test(l.trim()) && (!loose || /^\s{2,}/.test(l) || /^[a-z]/.test(l) && !/[.;:!?]$/.test(body));
      while (goesOn(lines[i + 1] || "")) {
        i++;
        body += " " + lines[i].trim();
      }
      if (lead) lead.marked = true;
      item(body, at, mark);
      continue;
    }
    if (para && OBSERVED.test(clean(t))) close();
    if (!para) para = { line, lines: [] };
    para.lines.push(t);
    if (loose && !(t.length >= 45 && !/[.:;!?]$/.test(t) && /^[a-z(]/.test(next) && !LIST.test(lines[i + 1]))) {
      close();
      plainList = false;
    }
  }
  close();
  return out;
}
var OBSERVED = /^\W*observed by\W*:/i;
function observerLines(source) {
  return blocks(source).filter((b) => b.type !== "heading" && OBSERVED.test(b.text)).map((b) => {
    const value = b.text.replace(OBSERVED, "").replace(/^[\s*:]+/, "").trim();
    const kind = /^none\b/i.test(value) ? "none" : /^(left to )?trust\b/i.test(value) ? "trust" : value ? "observer" : "empty";
    return { text: value, line: b.line, section: b.section, kind };
  });
}
function lineOfSentence(block, sentence) {
  if (!block.raw || block.raw.length < 2) return block.line;
  const start = sentence.slice(0, 24);
  const i = block.raw.findIndex((r) => clean(r).includes(start));
  return block.line + Math.max(0, i);
}
function fingerprint(text) {
  let a = 2166136261, b = 461845907;
  const t = text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  for (let i = 0; i < t.length; i++) {
    const c = t.charCodeAt(i);
    a = Math.imul(a ^ c, 16777619) >>> 0;
    b = Math.imul(b ^ c, 1540483477) >>> 0;
    b = (b ^ b >>> 13) >>> 0;
  }
  return a.toString(36).padStart(7, "0").slice(-6) + b.toString(36).padStart(7, "0").slice(-4);
}

// src/duties.mjs
var any = (list2) => list2.map((w) => w.replace(/ /g, "\\s")).join("|");
var WORK2 = any(WORK);
var ORDER2 = any(ORDER);
var PEOPLE2 = any(PEOPLE);
var small = (list2) => list2.map((w) => `[${w[0].toUpperCase()}${w[0]}]${w.slice(1).replace(/ /g, "\\s")}`).join("|");
var third = (v) => /(?:s|sh|ch|x|z)$/.test(v) ? v + "es" : /[^aeiou]y$/.test(v) ? v.slice(0, -1) + "ies" : v + "s";
var WORKS = any(WORK.map(third));
var WE_DO = any(ORDER.filter((v) => !WE_NOT.includes(v)));
var DOING = `(?:${any(WORK.map((v) => v.replace(/e$/, "")))})\\w?ing`;
var STARTS_WITH_VERB = new RegExp(`^(?:please |always |never |not |do not |don[’']t |\\w+ly )*(?:${ORDER2})\\b(?! (?:is|are|was|were|of|will|must|shall|may|can|has|have)\\b)`, "i");
var POWERS = /\b(?:may|can|might|prerogatives?|powers?|rights?|benefits?|not require|entitled to)\b[^.]*:$/i;
var NUMBER = "(?:\\d+(?:[.,]\\d+)?|one and a half|two and a half|half an?|three quarters of an?|a quarter of an?|one|two|three|four|five|six|seven|eight|nine|ten|twelve|fourteen|fifteen|twenty|thirty|forty-five|sixty|ninety)";
var UNIT = "(?:working |business |calendar )?(?:(?:minute|hour|day|week|month|year|min|hr)s?|h)";
var DATE = "(?:\\d{1,2}(?::\\d\\d)? ?(?:am|pm)|\\d{1,2}:\\d\\d|noon|midnight|the end of|(?:mon|tues|wednes|thurs|fri|satur|sun)day|\\d{4}-\\d{1,2}-\\d{1,2}|\\d{1,2}[-/.]\\d{1,2}[-/.](?:\\d{4}|\\d{2})|(?:\\d{1,2}(?:st|nd|rd|th)? )?(?:january|february|march|april|may|june|july|august|september|october|november|december|(?:jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec)(?= \\d|\\. \\d))(?: \\d{1,2}(?:st|nd|rd|th)?(?=,? \\d{4}))?(?:,? \\d{4})?|christmas|easter)";
var RHYTHM = "daily|nightly|weekly|bi-?weekly|fortnightly|semi-?monthly|monthly|bi-?monthly|quarterly|half-yearly|semi-?annually|bi-?annually|annually";
var TIME = new RegExp(`\\b(?:within (?:\\S+ ){0,2}?${NUMBER} ${UNIT}|within an? (?:hour|day|week|fortnight|month|year)|(?:by|before) ${DATE}|after ${NUMBER} ${UNIT}|every ${NUMBER} ${UNIT}|(?:once|twice|${NUMBER} times) (?:an?|per|each|every) (?:hour|day|week|fortnight|month|quarter|year)|(?:each|every) (?:other )?(?:working |business |school )?(?:minute|hour|day|weekday|weekend|night|morning|evening|week|fortnight|month|quarter|year|term|edition|meeting|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|on the (?:first|last|\\d+(?:st|nd|rd|th)) (?:working |calendar )?day|at least (?:once|twice|${NUMBER} times)|no later than|(?:at least )?${NUMBER} ${UNIT}[’'] (?:advance )?(?:written )?notice|${NUMBER} ${UNIT} (?:after|before)|on the (?:first|last|\\d+(?:st|nd|rd|th)) of (?:the|each|every) (?:month|quarter|year)|(?:on )?the (?:same|next) (?:day|evening|morning|week)|straight away|right away|at once|immediately|${RHYTHM})\\b`, "i");
var pieces = (...list2) => new RegExp(list2.join("|"), "i");
var BARE = /^(?:please )?(?:(?:do|does) not|never|always|do|dos|do[’']s|don[’']?ts?):$/i;
var exact = (...list2) => new RegExp(list2.join("|"));
var PERSONS = small(PEOPLE);
var START = "(?<=^|[;,:—] )";
var LY = "(?:\\w+ly )?";
var NAME = "[\\w’'-]+";
var NOT_VERB = "(?! (?:(?:is|are|was|were|of|will|must|shall|may|can|has|have|by|for|and|or|as)\\b|[—–\\d-]))";
var NO_AIM = "(?<!\\b(?:aim|goal|purpose|plan|idea|role|job|point|way|task|objective|intention|mission|here|free|open|up|able|due|welcome|likely|first|next|best|hard|easy|how|what|who|used|entitled|allowed|permitted|required|obliged|bound|expected|going)(?: [\\w’'-]+){0,3} )";
var RULES = [
  { id: "must-not", strength: "likely", label: "Says “must not”, “may not”, “not allowed” or “banned”", example: "Guests must not lend their key.", re: pieces(
    "\\b(?:must|shall) not\\b(?! (?:prevent|affect|prejudice|apply|constitute|mean))",
    "\\bmay not\\b(?! (?:be (?:in favou?r|able|aware|clear|obvious|possible|enough|sufficient)|have|always|receive|need|want|know|see))",
    `\\b(?:is|are) not ${LY}(?:${any(NOT_OK)})\\b`,
    `\\b(?:is|are|be) (?:${LY})(?:${any(BANNED)})\\b`,
    `${START}(?:no|neither) (?:${NAME} ){1,6}?(?:may|shall|can)\\b`,
    `${START}no ?(?:body|one) (?:${NAME} ){0,4}?(?:may|shall|can|is to|\\w+s)\\b`,
    "\\b(?:agrees?|commits?|undertakes?|pledges?|promises?) not to\\b",
    "\\b(?:must|shall|should|will|would|may|can|is|are|we|you|they) never\\b",
    // “We’d never share your data.”
    "(?<=\\b(?:we|you|they))[’']d never\\b",
    "(?:^|[,;:] )never (?:be |to )?\\w+(?= )"
  ) },
  { id: "conduct", strength: "likely", label: "Lists behaviour that a group wants or refuses", example: "Unacceptable behaviour includes insults.", re: pieces(
    `\\b(?:${any(UNWANTED)}) (?:${NAME} ){0,2}?(?:${any(CONDUCT)})\\b[^.:]*?(?:\\b(?:includes?|means?)\\b|:$)`,
    "\\b(?:expected|acceptable|appropriate|good|positive|welcome) (?:behaviou?rs?|conduct)\\b[^.:]*?(?:\\bincludes?\\b|:$)",
    "\\b(?:behaviou?rs?|conduct) that (?:contributes?|helps?|creates?)\\b[^.:]*\\bincludes?\\b",
    `\\b(?:following|these) (?:${NAME} )?(?:behaviou?rs?|conduct|actions?|activities)\\b[^.:]*:$`,
    "^(?:harassment|bullying|abuse|misconduct) (?:includes?|means)\\b[^.:]*:$",
    // The heading “Not allowed” or “Prohibited items” in front of a list
    `^(?:(?:(?:what|things that|items that) (?:is|are) )?(?:not (?:${any(NOT_OK)})|${any(BANNED)})|(?:${any(UNWANTED)}) (?:items|things)):$`,
    `^(?:the )?following (?:${NAME} ){0,3}?(?:is|are) (?:${LY})(?:not (?:${LY})(?:${any(NOT_OK)})|${any(BANNED)}):$`,
    `^(?:we|the ${NAME}) (?:do|does|will) not (?:tolerate|accept|allow|permit):$`,
    // “Do not:” or “Always:” in front of a list speaks to the reader.
    BARE.source
  ) },
  { id: "must", strength: "likely", label: "Says “must” or “shall”", example: "The treasurer must publish the accounts.", re: pieces(
    `\\b(?:must|shall)\\b(?! (?:not|have (?:${NAME} ){0,2}?(?:rights?|powers?|freedom)|be (?:entitled|deemed|free|equally)|enter into force|take effect|apply|mean|continue|expire|prevail)\\b)`
  ) },
  { id: "required", strength: "likely", label: "Says “required to”, “has to” or “mandatory”", example: "Members are required to sign in.", re: pieces(
    "(?<!\\b(?:may|might|could|can) )\\b(?:is|are|be) (?:required|obliged|obligated|bound|expected) to\\b",
    "(?<!\\b(?:ever|we) )\\b(?:has|have) to\\b",
    "(?:\\b(?:has|have)|[’']ve|[’']s) got to\\b",
    `\\b(?:is|are) (?:${any(NECESSARY)})\\b(?! to\\b)`
  ) },
  { id: "responsible", strength: "likely", label: "Says who is responsible or accountable", example: "The host is responsible for the noise.", re: pieces(
    // “Tell the leaders responsible for enforcement” gives no duty to the leaders.
    "(?:\\b(?:is|are|am|be|been|remains?|stays?|held|hold|makes?|feels?)|[’'](?:re|s|m))(?: (?!(?:to|by|with|from) )[\\w-]+){0,4}? (?:responsible|accountable|answerable) for\\b",
    "^(?:[\\w-]+ )?(?:responsible|accountable|answerable) for\\b",
    "\\b(?:is|are|remains?) (?:the )?(?:\\S+ ){0,3}?(?:own )?responsibility(?: of)?\\b",
    "\\b(?:has|have) (?:a|an|the) (?:(?:right|power|authority) and )?(?:duty|obligation|responsibility) to\\b"
  ) },
  { id: "agrees", strength: "likely", label: "Says “agrees to”, “commits to”, “undertakes to” or “pledges to”", example: "The company commits to publish its tests.", re: pieces(
    // “Workers can agree to be paid” and “we are committed to fairness” ask for no action.
    `(?<!\\b(?:can|may|might|could|if \\w+|when \\w+) )(?<!\\b(?:is|are|remain|stay|fully|deeply|strongly) (?=committed))\\b(?:agree[sd]?|commit(?:s|ted)?|undertakes?|undertook|undertaken|pledge[sd]?|promise[sd]?|covenants?|vows?)(?: \\w+ly)? to\\b`,
    `\\bcommitted to (?:${LY})${DOING}\\b`,
    // “You can expect us to reply within ten days.”
    "\\b(?:trust|expect|count on|rely on) us (?:not )?to\\b",
    // “Our promises:” in front of a list
    "\\b(?:our|we) (?:promises?|commitments?|commit|pledges?|undertakings?)\\b[^.]*:$",
    "\\b(?:re)?affirms? (?:their|its|our|the) commitment to\\b",
    "\\b(?:warrants?|guarantees?) that\\b"
  ) },
  { id: "needs", strength: "possible", label: "Says “needs” or “requires”", example: "Every payment needs approval.", re: pieces(
    "\\bneeds? to\\b(?! know)",
    "(?<!\\b(?:not|to|who|that|which|whose|function|job) )\\brequires?\\b(?! (?:it|them|this|that|further|more)\\b)",
    "\\brequires? that(?::$| (?:the|an?|all|any|each|every|no|\\w+s)\\b)",
    "^it is (?:\\w+ly )?(?:essential|important|necessary|vital|imperative) (?:that\\b(?! (?:you|we|they|people) (?:know|understand|feel|see|have)\\b)|for [^.,;]{2,40}? to\\b)",
    "\\bneeds? (?:(?:a|an|the|prior|written|simple|unanimous|absolute|two[- ]thirds|three[- ]quarters?|half|\\w+ly) )*(?:approval|consent|permission|agreement|majority|vote|endorsement|notice|signature)\\b",
    `\\bneeds? (?:at least |more than )?(?:${NUMBER}|both) [\\w-]+`,
    "\\b(?:is|are) needed (?:to|for|before)\\b"
  ) },
  { id: "cannot", strength: "possible", label: "Says “cannot”", example: "Members cannot vote by post.", re: pieces(
    "\\bcan(?: ?not|[’']t)\\b(?! (?:be sure|guarantee|know|say|see|tell|verify|find|help|always|afford|agree)\\b)"
  ) },
  { id: "only", strength: "possible", label: "Limits who may do something, or where", example: "Only members may vote.", re: pieces(
    "\\bonly (?:the |a |an )?[\\w’' -]{2,40}? (?:may|can|shall)\\b",
    "\\bmay only\\b",
    "\\bnot (?:[\\w’'-]+ ){0,7}?without\\b",
    "\\b(?:allowed|permitted) (?:\\S+ ){0,5}?only\\b",
    "\\bonly (?:allowed|permitted)\\b",
    "(?<!\\b(?:not|and) )\\bonly (?:with|after|by|if|when|in the presence of) \\w+",
    "\\b(?:is|are) (?:strictly )?(?:limited|restricted|reserved) (?:to|for)\\b",
    "\\bnowhere else\\b"
  ) },
  { id: "should", strength: "possible", label: "Says “should”", example: "Bookings should be made online.", re: pieces("\\bshould\\b", "\\bought to\\b") },
  { id: "asked", strength: "possible", label: "Asks someone to do something", example: "Guests are asked to leave quietly.", re: pieces(
    `\\b(?:is|are) ${LY}(?:asked|requested|instructed|reminded) (?:not )?to\\b`,
    `\\b(?:we|they|the ${NAME}) ${LY}(?:(?:asks?|requests?|expects?) (?:[\\w’'-]+ ){1,5}?|needs? (?:you|everyone|everybody|all \\w+|(?:our |the )?(?:${PEOPLE2})) )(?:not )?to (?:be|${ORDER2})\\b`
  ) },
  { id: "task", strength: "possible", label: "Says whose task it is", example: "The host is in charge of the keys.", re: pieces(
    "\\b(?:is|are) in charge of\\b",
    `\\b(?:is|are) ${LY}(?:tasked|charged|entrusted) with\\b`,
    "(?<!\\bnot )(?<!\\bnot be )\\bliable for\\b",
    "\\b(?:has|have) (?:the|a) (?:job|task|role) of \\w+ing\\b",
    `\\b(?:job|role|task|duty|duties)(?: of [^.,;]{2,40}?)? (?:is|are|includes?) (?:to (?:${ORDER2})|${DOING})\\b`,
    `(?:\\b(?:up to|duty of|job of|task of)|^it is for) (?!(?:you|us|them|him|her|everyone) )(?:the |an? |each |every |any )?[\\w’' -]{2,30}? to (?:be|${ORDER2})\\b`
  ) },
  { id: "will", strength: "possible", label: "Says “will” or “won’t”, as in a promise", example: "The council will repair the path.", re: pieces(
    "\\bwill(?: not)?\\b(?! (?:be able|likely|probably|depend|vary|mean|need|include|remain|apply|expire|find|notice|enjoy|love|count as|result in))",
    "\\bwon[’']t\\b(?! (?:be able|bite|always|apply|mind)\\b)",
    "\\b(?:we|they|I)[’']ll\\b(?! (?:be able|need|see|find|love|probably|likely|have to)\\b)",
    "\\b(?:is|are) (?:not )?going to\\b"
  ) },
  { id: "is-to", strength: "possible", label: "Says “is to”, “aims to” or “expects … to”", example: "They are to reply within three days.", re: pieces(
    `${NO_AIM}\\b(?:is|are) (?:not |then |always )?to (?:not |never |always )?(?:be|${ORDER2})\\b`,
    `^(?!to )(?!(?:${NAME} ){0,3}(?:go|goes|has|have|is|are|was|were|needs?|aims?|wants?|likes?|how|rights?|able|free|up|due|according|subject|in|as|with|access|steps?|ways?|reasons?|guide|welcome|thanks|refers?|relates?|appl(?:y|ies)|listen|talk|speak|write|repl(?:y|ies)|respond|belongs?|agrees?|commits?|contributes?|please|not|only) )(?:the |all |any )?${NAME}(?: ${NAME}){0,2} to (?:be|${ORDER2})\\b(?=.* (?:by|before|within|after|of|every|at)\\b)`,
    "\\b(?:we|they|it|council|company|team) (?:aims?|intends?|plans?|seeks?|strives?) to\\b",
    "\\b(?:we|they|council|company|team|college|school) expects? (?:[\\w’'-]+ ){1,4}?to\\b"
  ) },
  { id: "time", strength: "possible", label: "States a deadline or a rhythm", example: "Refunds are paid within 14 days.", re: new RegExp(TIME.source.replace(`|${RHYTHM})\\b`, `)\\b|\\b(?:${RHYTHM})(?=[.,;]|$)`), "i") },
  { id: "practice", strength: "possible", label: "Says what “we” do or never do", example: "We do not sell your data.", re: pieces(
    `\\bpolicy (?:is )?(?:not )?to (?:not |never )?(?:be|${ORDER2})\\b`,
    "^we (?:only use|use\\b.*\\bonly)\\b",
    `${START}(?:we|I) (?:always |also |only |${LY})(?:${WE_DO})\\b(?! (?:that|how|why)\\b)`,
    `^(?:we|(?:the|our) (?:${NAME} ){0,2}?(?!(?:${any(THINGS)})s? )${NAME}) (?:do|does) (?:not|n[’']t) (?:${ORDER2}|train|trade|track|profile)\\b(?! (?:to|that|as)\\b)`,
    `^(?:we|(?:the|our) (?:${NAME} ){0,2}?(?!(?:${any(THINGS)})s? )${NAME}) (?:do|does)n[’']t (?:${ORDER2}|train|trade|track|profile)\\b(?! (?:to|that|as)\\b)`
  ) },
  { id: "role", strength: "possible", label: "Says what a role does", example: "The secretary keeps the minutes.", re: exact(
    `(?:^|[,;:] |\\b(?:and|then) )(?:${small(["the", "each", "every", "any", "an", "a", "either"])}) (?:${NAME} ){1,4}?(?:(?:who|that) [^.,;]{3,60}? )?(?:${LY}|then )(?<!\\bas )(?:${WORKS})\\b(?! (?:of|is|are|and|or|as)\\b)`,
    `^(?:${small(["everyone", "everybody"])}) (?:who [^.,;]{3,60}? )?${LY}(?:${WORKS})\\b`,
    // “Staff who find a problem report it.”
    `^(?:[Aa]ll |[Tt]he |[Oo]ur )?(?:${PERSONS}) who [^.,;]{3,60}?(?<!\\bto) (?:${WORK2}) (?:the|it|them|their|an?|this|that|all|any|every)\\b`,
    `^(?:[Tt]he )?(?:[Ll]ast|[Ff]irst|[Nn]ext) (?:one|person|member|user|volunteer)(?: ${NAME}){0,2}? (?:${WORKS})\\b`,
    `(?:^|[,;:] )(?:[Aa]ll |[Tt]he |[Oo]ur )?(?:${NAME} ){0,2}?(?:${PERSONS})(?: (?:of|in|on|from) (?:the |a |our )?(?:${NAME} ){0,3}?${NAME})? (?:${LY}|then )(?:${WORK2})\\b(?! (?:of|is|are|and|or|as)\\b)`
  ) },
  { id: "done", strength: "possible", label: "Says that something is done, often without saying by whom", example: "The minutes are sent to all members.", re: pieces(
    `(?<!\\bwhether (?:${NAME} ){1,4})\\b(?:is|are) (?:then |also |always |${LY})(?:${any(DONE)})\\b(?! (?:to be|as|that|by law))`,
    "\\b(?:is|are|will be) made public\\b",
    `^(?:${NAME} ){1,6}?(?:go|goes) (?:up )?(?:to|on)\\b`,
    "\\b(?:stays?|remains?|is|are|be) (?:strictly )?(?:private|confidential)\\b"
  ) },
  { id: "order", strength: "possible", label: "Reads like an instruction", example: "Keep the gate closed. No fires.", re: pieces(
    "^(?:remember|be sure|make sure|take care|see) to\\b",
    "^(?:make sure|be sure|see) that\\b",
    // “Quiet after 10 pm.” “Lights off.” “Dogs on leads only.”
    "^(?:quiet|silence)\\b(?! \\w+$)(?! (?:room|area|place|space|zone|carriage)s?\\b)",
    "\\b(?:lights?|music|heating|shoes|phones?|doors?|windows?|gates?) (?:off|out|closed|locked|shut|down|low)\\b(?=[.,;]|$| (?:after|by|before|when|at)\\b)",
    "^[A-Z][\\w-]+(?: [\\w-]+){1,4} only[.!]?$",
    "^(?:please|always|never|do not|don[’']t|no|avoid)\\b(?! (?:one|longer|matter|objection|vote|table|file)\\b)",
    `^${LY}(?:${ORDER2})\\b${NOT_VERB}`,
    `\\bplease (?:do not |not |always |never )?(?:${ORDER2})\\b`,
    // “If you borrow a tool, bring it back.”
    `^(?:if|when|whenever|before|after|once|unless) [^,:;]{3,140}[,:] (?:then )?(?:please |always |never |do not |don[’']t )?(?:${ORDER2})\\b${NOT_VERB}(?! (?:must|shall|should)\\b)`
  ) }
];
var longForm = (s) => s.replace(/\b(\w+)[’']s (?=got to\b)/gi, "$1 has ").replace(/\bcan[’']t\b/gi, "cannot").replace(/\bwon[’']t\b/g, "will not").replace(/\bWon[’']t\b/g, "Will not").replace(/\bshan[’']t\b/gi, "shall not").replace(/\b(\w+)n[’']t\b/gi, "$1 not").replace(/\b(\w+)[’']ll\b/gi, "$1 will").replace(/\b(we|you|they|I)[’']ve\b/gi, "$1 have").replace(/\b(we|you|they)[’']re\b/gi, "$1 are");
var NEED_NOT = /\b(?:need not|needn[’']t|(?:does|do|is|are|did) not (?:have to|need to|required to|obliged to)|(?:do|does|did)n[’']t (?:have|need) to|not required\b|no one (?:is (?:required|expected)|has to|needs to)|no duty|creates? no|not a duty|no one is (?:made|held)|without (?:having|needing) to)\b|^no \w+(?: \w+)? (?:is|are) (?:required|needed)\b/i;
var NOT_A_DUTY = [
  /\?\s*[”"]?$/,
  /^(?:who|what|how|why|whether)\b(?!.*\b(?:must|shall|stays?|remains?)\b)[^,]*$/i,
  /^(?:read more|see|click)\b/i,
  /^for (?:more|further|additional) (?:details?|information|guidance|help)\b/i,
  // Two nouns, as in a table of contents
  /^(?:conduct|contact|issue|record|release|report|return|review|support|test) (?:details|forms?|guidelines?|information|keeping|pages?|polic(?:y|ies)|procedures?|process(?:es)?)[.:]?$/i,
  /^(?:please )?(?:contact|e-?mail|call|write to|visit) .{2,60}\b(?:questions?|quer(?:y|ies)|more (?:information|details))\b/i,
  /^(?:note|example|optional|disclaimer|definition)\s*:/i,
  /\b(?:is defined as|has the same meaning)\b/i,
  // “This includes …” explains the sentence before it.
  /^(?:this|these|it|examples?) includes?\b(?!.*\b(?:must|shall)\b)/i
];
var CLOCK = /\b(?:\d+(?:[.,:]\d+)*|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|sixty|ninety|hundred|few|several|many|more|fewer|extra|additional|couple of)(?:[- ](?:one|two|three|four|five|six|seven|eight|nine))?(?: \(\d+\))?[ -](?:more |extra |additional |consecutive |full |whole |clear )?minutes?\b/gi;
var REPORTS = /\b(?:made public|goes? (?:up )?(?:on|to)|post|posts|posted|publish|publishes|published|publishing|publicly|report|reports|reported|record|records|recorded|notify|notifies|notified|inform|informs|informed|tell|tells|told|disclose|discloses|disclosing|disclosed|share|shares|shared with|announce|announces|announced|announcement|display|displays|displayed|visible|notice of|written notice|itemi[sz]ing|statement|register|logged|minutes|advise|advises)\b/i;
var VAGUE2 = new RegExp(`\\b(?:${any([...VAGUE].sort((a, b) => b.length - a.length))})\\b`, "gi");
var PASSIVE = /\b(?:must|shall|should|will|may|to|is|are)(?: not)?(?: \w+ly)? be(?: \w+ly)? ((?!open\b)\w+(?:ed|en|wn|pt|ld|nt|id|ne|ck|ade|et|ut|ought|own)|run|built|lost|read|cut|put|set|met)\b/i;
var PASSIVE_HERE = /^\W*(?:must|shall|should|will|may|(?:is|are) \w+ to|(?:has|have|needs?) to)(?: (?:not|never|always|also|only))*(?: \w+ly)?(?: be| there be)\b/i;
var WHOSE = new RegExp(`\\b(?:that|up to|is for|(?:duty|job|task|role) of|(?:essential|important|necessary|vital|imperative) for) ((?:(?:the|an?|all|any|each|every) )?(?:other )?[\\w’'-]+(?: [\\w’'-]+){0,2}?)(?= (?:of|to|is|are|has|have|must|can|includes?|${WORK2}|${WORKS})\\b)`, "i");
function owner(sentence, hit, lead) {
  const id = hit.rule.id;
  const said = hit.m[0], rest = sentence.slice(hit.m.index + said.length), front = sentence.slice(0, hit.m.index);
  if (id === "conduct") return BARE.test(lead || "") ? "You" : "Everyone";
  const all = !lead && front.match(/(?:^|[,;] )(we|you)(?: as [^.;]*|, (?:the|as) [^.;]*,) ?$/i);
  if (all) return tidy(all[1]);
  const policy = !lead && (front + said).match(/(?:\b(our)|([\w-]+(?: [\w-]+)?)[’'](?:s )?) ?policy\b(?=[^.;]{0,12}\bto\b)/i);
  if (policy) {
    const x = policy[2]?.replace(/^(?:is|it|that) /i, "");
    return policy[1] ? "We" : x[0].toUpperCase() + x.slice(1);
  }
  if (new RegExp(`\\b(?:is|are|be) .*\\b(?:${any([...NOT_OK, ...BANNED, ...NECESSARY])})$`, "i").test(said) && !/^ (?:to|from)\b/.test(rest)) return "Everyone";
  if (id === "only" && (/nowhere else/i.test(said) || /^ be\b/.test(rest))) return "Everyone";
  if (id === "only" && /\bonly (?:with|after|by|if|when|in)\b/i.test(said)) return STARTS_WITH_VERB.test(sentence) ? "You" : subject(sentence);
  if (/\bus (?:not )?to$/i.test(said) || id === "agrees" && /^(?:our|we) /i.test(said)) return "We";
  if (id === "needs" && /\b(?:approval|consent|permission|agreement|majority|vote|endorsement|notice|signature)$/i.test(said)) {
    const x = tidy(sentence.slice(0, hit.m.index));
    return ROLE.test(x) ? x : "";
  }
  const told = said.match(/\b(?:asks?|requests?|needs?|expects?) (.+?)(?: not)? to [\w-]+$/i) || (id === "needs" && /\b(?:that|for)\b/i.test(said) || id === "task" ? sentence.slice(hit.m.index).match(WHOSE) : null) || (["task", "responsible"].includes(id) ? sentence.match(/\b((?:the|an?|each|every) (?:[\w-]+ ){0,2}?[\w-]+|[A-Z][\w-]+)[’']s (?:own )?(?:responsibility|job|role|task|duty|duties)\b/i) : null);
  if (told) return tidy(told[1]);
  if (id === "task") {
    const your = sentence.match(/^(your|our|my) (?:job|role|task|duty)/i);
    if (your) return { your: "You", our: "We", my: "I" }[your[1].toLowerCase()];
  }
  if (id === "practice") return tidy(sentence.match(/(?:^|[,;:] )(we|I)\b/i)?.[1] || sentence.match(/^(.+?) (?:do|does)(?: |n[’']t)/i)?.[1] || "");
  const pronoun = said.match(/^(we|you|they|I)(?: |[’']ll)/i);
  if (pronoun && !/ expects? /i.test(said)) return tidy(pronoun[1]);
  if (id === "is-to") {
    const x = said.match(/ expects? (.+) to$/i) || said.match(/^((?:the |all |any )?[\w’' -]+?) to \w+$/i);
    if (x && !/\b(?:is|are)$/i.test(x[1])) return tidy(x[1]);
  }
  if (id === "responsible") {
    const you = sentence.match(/(?:^|[,;] )(you|we|they)(?:[’']re| are| remain| stay)\b/i);
    if (you) return tidy(you[1]);
  }
  if (id === "order") return /^(?:no|quiet|silence)\b|^[A-Z][\w-]+(?: [\w-]+){1,4} only[.!]?$/i.test(sentence) ? "Everyone" : "You";
  if (id === "responsible") {
    const r = sentence.match(/\bresponsibility of ((?:the |an? )?[@\w’'-]+(?: [\w’'-]+){0,3}?)(?=[.,;]| (?:who|that|to|for|and|within|in|until)\b|$)/i) || sentence.match(/\b((?:the |an? )?[\w-]+(?: [\w-]+){0,2}?)[’']s own responsibility/i);
    if (r) return tidy(r[1]);
  }
  if (id === "done") return byWhom(sentence);
  const who = sentence.match(/\b(the [\w’' -]+?|[A-Z][\w’']+(?: [A-Z][\w’']+)*), who (?:\w+ly )?\w+s\b/);
  if ((id === "time" || id === "role") && who) return tidy(who[1]);
  if (id === "time" || id === "role") {
    const m = ruleById("role").re.exec(sentence);
    if (m) return tidy(m[0].replace(/^[,;:]? ?(?:and |then )?/, "").replace(/\s+(?:who|that)\s.*$/, "").replace(/(?:\s+\w+ly)?\s+\w+$/, (x) => /\s(?:who|that)\s/.test(m[0]) ? x : ""));
    return PASSIVE.test(sentence) || /\b(?:is|are) (?:\w+ly )?\w+(?:ed|id|en|pt|ld)\b/.test(sentence) ? byWhom(sentence) : subject(sentence);
  }
  const src = (lead ? sentences(lead).pop() : sentence).replace(/\([^)]*\)/g, (x) => " ".repeat(x.length));
  const at = lead ? src.search(/\b(?:must|shall|will|should|agrees?|commits?|undertakes?|pledges?|is|are|has|have)\b/i) : hit.m.index;
  if (!lead && PASSIVE_HERE.test(sentence.slice(at)) && PASSIVE.test(sentence.slice(at, at + 60))) return byWhom(sentence.slice(at));
  let s = src.slice(0, Math.max(0, at)).trim();
  if (at <= 0 && /^(?:only|no|neither)\b/i.test(src)) s = src.split(/\b(?:may|shall|can)\b/i)[0];
  const parts2 = s.split(/(?:^|[,;:“"]\s*|\s[–—-]\s+|\s+(?:but|so|because|that|where|when|if|while)\s+)(?=[\w“])/i).map((x) => x.trim()).filter(Boolean);
  let part = parts2.length ? [...parts2].reverse().find((x) => tidy(x) && !/^\w+ing\b/.test(x)) || parts2[parts2.length - 1] : s;
  const and = part.lastIndexOf(" and ");
  if (and > 0 && /\b(?:is|are|was|has|have|may|must|shall|will|can|does|do|not)\b|^\w+(?: \w+){0,4}? \w+s \w+/.test(part.slice(0, and)) && !/^(?:the |a |an )?[\w-]+s$/i.test(part.slice(0, and))) part = part.slice(and + 5);
  if (/^[a-z]/.test(part) && STARTS_WITH_VERB.test(part)) part = subject(src) || part;
  if (/^(?:is|are|also|then)$/i.test(part) || /\b(?:is|are|was|has|have|may|must|shall|will|can)\b/i.test(part)) part = part.split(/\s*\b(?:is|are|was|has|have|may|must|shall|will|can)\b/i)[0] || subject(src);
  part = part.replace(/\s+(?:also|then|therefore|always|further|generally|hereby|and)$/i, "");
  return tidy(part);
}
function byWhom(s) {
  const m = s.match(/(?:ed|en|wn|pt|ld|nt|id|ne|ck|de|et|ut|ght|un|ot|ad|eld) by ((?:the|an?|that|any|another|either|two) [\w’' -]+?|[A-Z][\w’']+(?: [A-Z][\w’']+)*)(?=[.,;)]| (?:in|on|at|as|within|to|for|with|when|if|and|or|under|using|before|after|by)\b|$)/);
  if (m && !/^(?:the |an? )?(?:use|time|end|date|means|way|commit|e?mail|vote|deadline|majority)\b/i.test(m[1])) return tidy(m[1]);
  const people2 = s.match(new RegExp(`\\bby ((?:[\\w-]+ ){0,2}?(?:${PEOPLE2}))\\b`));
  return people2 ? tidy(people2[1]) : "";
}
function tidy(s) {
  s = s.replace(/^\s*(?:and|or|but|so)\s+/i, "").replace(/^(?:step|rule|article|section|clause|point|part)\s+[\d.]*\d[.):]+\s+/i, "").replace(/^(you|we|they|he|she|it)[’'](?:ll|re|ve|d)\b/i, "$1");
  s = s.replace(/^[^\p{L}]+|[^\p{L}\d)’']+$/gu, "").trim();
  s = s.replace(/^(?:however|therefore|thus|also|additionally|furthermore|moreover|finally|instead|further|otherwise|similarly)\b,? ?/i, "").replace(/^(we|you|they) [a-z]+$/i, "$1").replace(/ becomes? .*$/, "");
  if (/^(?:that|this) (?:person|member|company|party|body|group)$/i.test(s)) return s[0].toUpperCase() + s.slice(1);
  const late = s.match(/^(?:prior to|before|after|during|following|at|in) [^,]*? ((?:the|an?|each|every) (?:(?:of|in|on|for|at) (?:the|an?) |(?!(?:the|an?|each|every) )[\w-]+ ){0,4}?[\w-]+)$/i);
  if (late && ROLE.test(late[1].replace(/ (?:of|on|in|for|with|from) .*$/, ""))) s = late[1];
  if (!s || /^(?:if|when|where|unless|until|in|on|at|for|to|by|with|this|that|these|those|there|which|as|during|after|before|once|upon|because|not|never|only if|both|but|then|prior to|following)\b/i.test(s)) return "";
  if (s.split(/\s+/).length > 9) s = s.split(/\s+(?:who|that|which|making|for|of|in|on|with)\s+/)[0];
  return s.split(/\s+/).length > 9 ? "" : s[0].toUpperCase() + s.slice(1);
}
function sideKey(who) {
  return (who || "").toLowerCase().replace(/^(?:each|any|all|one|none|some|most|either|neither) of (?:the |our |these |those )?/, "").replace(/[’']s\b/g, "").replace(/\s+(?:who|that|which|making|responsible|of|for|in)\b.*$/, "").replace(/^(?:the|a|an|any|each|every|all|no|only|either|both|other|two|one|this|that|these|those|their|his|her|its|our|your)\s+/g, "").replace(/^(?:the|other)\s+/, "").replace(/[^\p{L}\p{N} -]/gu, "").trim().replace(/ies$/, "y").replace(/([^s])s$/, "$1");
}
var REFUSED = new RegExp(`\\b(?:${any([...UNWANTED, ...BANNED])}|harassment|bullying|abuse|misconduct|don[’']?ts|not (?:${LY})(?:${any(NOT_OK)}))\\b`, "i");
var plural = (w) => `${/y$/.test(w) ? w.slice(0, -1) + "(?:y|ies)" : w + "(?:e?s)?"}`;
var CONTENT = /\b(?:application|complaint|letter|minute|notice|proposal|record|report|request)s? (?:explains?|gives?|includes?|lists?|says?|shows?|states?)$/i;
var THING = new RegExp(`\\b(?:${THINGS.map(plural).join("|")})$`, "i");
var ROLE = new RegExp(`\\b(?:${[...ROLES, ...PEOPLE, ...PEOPLE.map((w) => w.replace(/ies$/, "y").replace(/([^s])s$/, "$1"))].map(plural).join("|")})$`, "i");
var PRONOUN = /^(?:they|it|he|she|their|both|this|these|who|which|nobody|no one)$/i;
function readText(source, { file = "" } = {}) {
  const duties = [], layout = [], seen = /* @__PURE__ */ new Map();
  const all = blocks(source, { all: true });
  let head = "";
  for (const b of all) {
    if (b.type === "heading" || b.type === "text" && b.text.length < 40) {
      head = b.text.replace(/^[\d.()\s]+/, "").replace(/:?$/, ":");
      if (!BARE.test(head) && !(REFUSED.test(head) && ruleById("conduct").re.test(head))) head = "";
    } else if (b.type !== "item") head = "";
    else if (head && !b.lead) b.lead = head;
  }
  const split = /* @__PURE__ */ new Map();
  for (const b of all) if (b.type === "item" && b.lead) {
    const x = split.get(b.lead) || [0, 0];
    x[STARTS_WITH_VERB.test(b.text.replace(/^to /i, "")) ? 0 : 1]++;
    split.set(b.lead, x);
  }
  const conduct = (lead) => ruleById("conduct").re.test(sentences(lead).pop() || "");
  const perItem = (lead) => {
    const x = split.get(lead);
    return !!x && (x[0] >= x[1] || /\bthat:$/i.test(lead) || conduct(lead));
  };
  const leadWho = /* @__PURE__ */ new Map(), topicOf = /* @__PURE__ */ new Map();
  const thing = (who) => (THING.test(who) || THING.test(who.replace(/ (?:of|to|in|for|by|on|from|with|between|or) .*$/, "").replace(/ (?:deemed|considered|made|taken|given|held|used)$/, ""))) && !/^(?:(?:the |an? |any |each |every )?(?:person|people|member|party|body|one)s?|whoever|anyone|everyone|someone|those who)\b/i.test(who);
  const noOne = (who) => !who || PRONOUN.test(who) || thing(who) || /^(?:being|coming|doing|going|having|joining|leaving|letting|living|making|staying|taking|using)\b/i.test(who);
  const name = (who, fallback) => {
    const w = noOne(who) ? fallback : who;
    return noOne(w) ? "" : w;
  };
  let lastWho = "", lastSection = null;
  for (const b of all) {
    const shown = { type: OBSERVED.test(b.text) ? "observed" : b.type, line: b.line, section: b.section, ...b.mark ? { mark: b.mark } : {}, ...b.level ? { level: b.level } : {}, parts: [] };
    layout.push(shown);
    if (["heading", "aside"].includes(b.type) || OBSERVED.test(b.text) || /^ends?:/i.test(b.text)) {
      shown.parts.push({ text: b.text });
      continue;
    }
    if (b.section !== lastSection) {
      lastSection = b.section;
      lastWho = "";
    }
    const leadIn = b.lead ? sentences(b.lead).pop() : null;
    const list2 = b.type === "item" && b.lead && perItem(b.lead);
    const leadRule = !list2 ? null : conduct(leadIn) ? { rule: ruleById("conduct"), m: ruleById("conduct").re.exec(leadIn) } : match(longForm(leadIn));
    sentences(b.text).forEach((source2, i) => {
      const part = { text: source2 }, s = longForm(source2);
      shown.parts.push(part);
      const opens = /:$/.test(source2) && split.has(b.text);
      const topics = opens && !perItem(b.text) ? all.filter((x) => x.type === "item" && x.lead === b.text).map((x) => x.text) : [];
      if (opens) {
        const m = match(s), label2 = s.replace(/:$/, "");
        leadWho.set(b.text, name(m ? owner(s, m, null) : subject(s) || (label2.split(" ").length < 5 && ROLE.test(label2) ? tidy(label2) : ""), lastWho));
      }
      if (opens && perItem(b.text)) {
        lastWho = subject(s) || lastWho;
        return;
      }
      const label = s.match(/^([A-Z][\w’'-]*(?: [\w’'-]+){0,3}):\s/);
      if (label) lastWho = label[1];
      let hit = match(s);
      let lead = null;
      if (list2 && i === 0 && leadRule && !["time", "order", "role"].includes(leadRule.rule.id)) {
        hit = leadRule;
        lead = leadIn;
      }
      if (hit && !lead && hit.rule.strength !== "likely" && !/\b(?:must|shall)\b/i.test(s) && (b.type === "item" && b.lead && POWERS.test(b.lead) && !/\b(?:must|shall|agrees?|responsible)\b/i.test(leadIn) || b.type === "cell" || /:$/.test(s) && !topics.length)) hit = null;
      if (hit && b.lead && topicOf.has(b.lead) && (hit.rule.strength !== "likely" && /^[a-z]/.test(s) || /^(?:how|that|what|whether|which|who|whom|why)\b/i.test(s) || /^(?:if|when|where)\b[^,]*$/i.test(s))) hit = null;
      if (!hit) {
        if (b.lead && topicOf.has(b.lead)) {
          part.id = topicOf.get(b.lead);
          part.topic = true;
        }
        lastWho = subject(s) || lastWho;
        return;
      }
      const from = b.lead ? leadWho.get(b.lead) || "" : "";
      let who = owner(s, hit, lead && longForm(lead));
      const inClause = PRONOUN.test(who) && s.match(/^(?:if|when|whenever|once|before|after|unless) ((?:the |a |an |any |each )?[\w’'-]+(?: [\w’'-]+)?) (?:cannot|can|do|does|is|are|has|have|wants?|needs?|leaves?|must|may)\b/i);
      if (inClause && !PRONOUN.test(inClause[1]) && !/^(?:it|you|we|there|this|that)$/i.test(inClause[1])) who = tidy(inClause[1]);
      who = lead ? name(who, from) : PRONOUN.test(who) ? name(lastWho, from) : name(who, from);
      if (!lead && hit.rule.id !== "order") lastWho = subject(s) || who || lastWho;
      const kind = kindOf(s, hit, lead && longForm(lead));
      if (!who && kind === "not") who = "Everyone";
      const quote = source2.replace(/[;,]\s*(?:and|or)?\s*$/i, "").replace(/:$/, "").trim();
      const id0 = fingerprint([lead || "", quote, ...topics].join(" "));
      const n = (seen.get(id0) || 0) + 1;
      seen.set(id0, n);
      const id = n > 1 ? `${id0}-${n}` : id0;
      part.id = id;
      if (topics.length) topicOf.set(b.text, id);
      const t = quote.match(TIME);
      const strong = hit.rule.id === "order" && /^(?:please|always|never|do not|don[’']t|no)\b/i.test(s) || hit.rule.id === "will" && lead;
      duties.push({
        id,
        quote,
        topics: topics.map((t2) => t2.replace(/[;,.]\s*(?:and|or)?\s*$/i, "")),
        lead,
        who,
        section: b.section,
        line: lineOfSentence(b, source2),
        file,
        rule: hit.rule.id,
        word: lead || hit.rule.id === "role" ? "" : hit.m[0].trim(),
        strength: strong ? "likely" : hit.rule.strength,
        kind,
        time: t ? t[0] : "",
        vague: [...new Set((quote.match(VAGUE2) || []).map((x) => x.toLowerCase()))]
      });
    });
  }
  return { blocks: layout, duties };
}
var findDuties = (source, options) => readText(source, options).duties;
function kindOf(quote, hit, lead) {
  if (hit.rule.id === "conduct") return REFUSED.test(lead || quote) || /\b(?:not(?: (?:tolerate|accept|allow|permit))?|never):$/i.test(lead || "") ? "not" : "do";
  const near = lead ? "" : hit.m[0] + quote.slice(quote.indexOf(hit.m[0]) + hit.m[0].length).split(/[\s,.;:]+/).slice(0, 2).join(" ");
  if (hit.rule.id === "must-not" || /\b(?:not|never)(?: to)?:?$/i.test(lead || "") || /^(?:please )?(?:not|no|never|do not|don[’']t)\b/i.test(quote) || /\bnowhere else\b/i.test(quote)) return "not";
  if (hit.rule.id === "order" ? /\b(?:never|do not|don[’']t) \w+$/i.test(hit.m[0]) : /\b(?:not|never|cannot|(?:wo|ca|do|must)n?[’']t)\b/i.test(near)) return "not";
  return REPORTS.test(quote.replace(CLOCK, "").replace(/\b(?:constitutional |the )?record(?: keepers?)?\b(?= |[.,;:]|$)/gi, (x) => /^record$/i.test(x) ? x : "")) ? "report" : "do";
}
var MANY = `(?:${small("all some most many several both other our your their its these those only two three four five six seven eight nine ten".split(" "))}|\\d+)`;
var ONE = `(?:${small("the an a each every any no one".split(" "))})`;
var THIRD = any([...ORDER.map(third), ..."aims appears becomes belongs consists contains covers depends exists expects explains feels gets goes happens hopes intends knows lies lives looks means needs plans refers relates says seeks seems starts stops thinks wants works".split(" ")]);
var FIRM_VERB = "(?:must|shall|will|may|should|can)";
var PLAIN_VERB = "(?:is|are|has|have|do|does|agrees?|commits?|recogni[sz]es?|understands?|acknowledges?|intends?|receives?|holds?)";
var subjectBefore = (verb, few) => new RegExp(`^((?:${few} ){0,2}(?!(?:${ONE}|${MANY}) )[\\w’'-]+(?: [\\w’'-]+){0,3}?)(?: (?:who|that|making|responsible for) [^.,;]+?)? ${verb}\\b`);
var SUBJECT = [subjectBefore(FIRM_VERB, `(?:${ONE}|${MANY})`), subjectBefore(`(?:${FIRM_VERB}|${PLAIN_VERB}|${THIRD})`, `(?:${ONE}|${MANY})`), subjectBefore("[a-z]\\w*s", ONE)];
function subject(s) {
  if (STARTS_WITH_VERB.test(s)) return "";
  if (/^we\b/i.test(s)) return "We";
  const m = s.match(SUBJECT[0]) || s.match(SUBJECT[1]) || s.match(SUBJECT[2]);
  if (!m || /^(?:if|when|where|in|on|at|for|to|this|that|these|those|there|it|they|he|she|as|such|not|what|how|who)\b/i.test(m[1])) return "";
  return tidy(m[1]);
}
function match(s) {
  if (NEED_NOT.test(s)) {
    const rest = s.split(/(?<=[,;]) | (?=but )/).filter((part) => !NEED_NOT.test(part)).join(" ");
    if (!/\b(?:must|shall)\b/i.test(rest)) return null;
  }
  if (NOT_A_DUTY.some((re2) => re2.test(s))) return null;
  const when = (s.match(/^(?:if|when|whenever|where|while|unless|until|before|after|once|as|because|since|although)\b[^,:]{3,160}[,:] /i) || [""])[0].length;
  let first2 = null;
  for (const id of ["must-not", "must", "required", "responsible", "agrees", "needs", "cannot", "should", "will", "is-to"]) {
    const rule = ruleById(id);
    let m = rule.re.exec(s);
    if (m && m.index < when) {
      const later = rule.re.exec(s.slice(when));
      if (later) {
        later.index += when;
        m = later;
      }
    }
    if (m && (!first2 || first2.m.index < when && m.index >= when || m.index < first2.m.index && (m.index >= when || first2.m.index < when))) first2 = { rule, m };
  }
  if (first2 && first2.m.index < when) {
    const rest = match(s.slice(when));
    if (rest) rest.m.index += when;
    return rest;
  }
  if (first2) return first2;
  for (const rule of RULES) {
    const m = rule.re.exec(s);
    if (m) {
      if (m.index < when && rule.id !== "order" && rule.id !== "conduct") {
        const later = rule.re.exec(s.slice(when));
        if (!later) continue;
        later.index += when;
        return { rule, m: later };
      }
      if (rule.id === "time") {
        const o = ruleById("order").re.exec(s);
        if (o) return { rule: ruleById("order"), m: o };
      }
      if (rule.id === "time" && /\b(?:can|may)\b/i.test(s)) continue;
      if (rule.id === "role" && !/ who /i.test(m[0]) && !CONTENT.test(m[0]) && THING.test(m[0].replace(/^[,;:]? ?(?:and |then )?/, "").replace(new RegExp(`(?: ${LY.slice(0, -1)})? \\w+$`), ""))) continue;
      if (rule.id === "time" && !new RegExp(`\\b(?:is|are|begins?|starts?|ends?|concludes?|${WORKS}|${WORK2})\\b`, "i").test(s)) continue;
      return { rule, m };
    }
  }
  return null;
}
var DUTY_WORD2 = "(?:must|shall|has to|have to|is required to|are required to|is responsible for|are responsible for|undertakes? to|commits? to)";
var SECOND = new RegExp(`(?:(?<=[,;]) | )(?=(?:(?:and|but|while) )?(?:(?:then|also) )?(?:[\\w’'-]+ ){0,6}?${DUTY_WORD2}\\b)`, "gi");
var OWN = new RegExp(`\\b${DUTY_WORD2}\\b`, "i");
var TASK = new RegExp(` (?=and (?:then |also )?(?:${WORK2}) (?:the|an?|all|any|each|every|its|their|his|her|our|your)\\b)`, "i");
var ruleById = (id) => RULES.find((r) => r.id === id);
var LISTS = [["verbs", WORK], ["instructions", ORDER.slice(WORK.length)], ["people", PEOPLE], ["done", DONE], ["things, which cannot have a duty", THINGS], ["verbs that are no promise after “we”", WE_NOT], ["words that people read in different ways", VAGUE]];

// src/review.mjs
var QUESTION_SET = "1.0-draft";
var RESULTS = {
  would: { label: "Someone would see it anyway", short: "would be seen anyway", mark: "●" },
  could: { label: "Only someone who checks would see it", short: "seen only by someone who checks", mark: "◐" },
  owner: { label: "Only the one who must do it would know", short: "known only to the one who must do it", mark: "◔" },
  none: { label: "No one would know", short: "known to no one", mark: "○" },
  unclear: { label: "Unclear: the text does not say what a breach is", short: "unclear", mark: "?" },
  trust: { label: "Left to trust, on purpose", short: "left to trust", mark: "◇" },
  open: { label: "Not marked yet", short: "not marked", mark: "–" }
};
var RESULT_ORDER = ["would", "could", "owner", "none", "unclear", "trust", "open"];
var NOTICE = [
  ["would", "Someone would see it without looking for it"],
  ["could", "Only someone who checks would see it"],
  ["owner", "Only the one who must do it would know"],
  ["none", "No one would know"],
  ["unclear", "I cannot say. The text does not tell what a breach is"]
];
var SOON = [["", "Choose"], ["day", "the same day"], ["week", "within a week"], ["month", "within a month"], ["year", "within a year"], ["later", "after more than a year"], ["unknown", "I do not know"]];
var HARD = [["none", "No obstacle that I can see"], ["effort", "It takes time or money"], ["awkward", "It is awkward"], ["risk", "They could lose something, such as a job, a home or their membership"]];
var POWER = [["", "Choose"], ["less", "less power than the one who must do it"], ["same", "about the same power"], ["more", "more power"], ["unknown", "I do not know"]];
var blankAnswers = () => ({ notice: "", observer: "", sign: "", soon: "", tell: "", tellSaid: "", hard: [], power: "", records: "", trust: false, trustWhy: "", note: "" });
function current(a) {
  const x = { ...blankAnswers(), ...a || {} };
  if (x.trust) return { ...blankAnswers(), trust: true, trustWhy: x.trustWhy, note: x.note };
  return { ...x, observer: observerIn(x), trustWhy: "", tell: x.tellSaid === "no" ? "" : x.tell };
}
function resultOf(a) {
  if (!a) return "open";
  if (a.trust) return "trust";
  return ["would", "could", "owner", "none", "unclear"].includes(a.notice) ? a.notice : "open";
}
var observerIn = (a) => {
  const t = (a?.observer || "").trim();
  return /^[^\p{L}\p{N}]*$|^(?:the )?(?:no ?body|no[ -]?one|none|nil|n\/a|unknown|tbd|tbc|not sure|nothing|no|i (?:do not|don[’']t) know)[^\p{L}\p{N}]*$/iu.test(t) ? "" : t;
};
var dated = (t) => TIME.test(t) || /\b(?:(?:at|before|after|during) (?:the|each|every) (?:[\w-]+ )?(?:meetings?|assembly|visit|start|end|handover|review|inspection|check|count|class|session|vote|elections?)|on the (?:first|second|third|last|\d+(?:st|nd|rd|th)) \w+|in (?:january|february|march|april|may|june|july|august|september|october|november|december)|on \d+ \w+)\b/i.test(t);
function missingIn(a) {
  const r = resultOf(a), who = observerIn(a);
  if (!["could", "owner", "none", "unclear"].includes(r) || !who) return "who";
  return !(a.sign || "").trim() ? "sign" : r === "could" && !dated(who) ? "when" : "";
}
var closes = (a) => missingIn(a) === "";
function gapsOf(duty, a) {
  const r = resultOf(a);
  const g = [];
  if (r === "open" || r === "trust") return g;
  const seen = r === "would" || r === "could";
  if (r === "unclear") g.push("unclear");
  if (seen && a.tellSaid === "no") g.push("tell");
  if (seen && ["month", "year", "later"].includes(a.soon)) g.push("slow");
  if (seen && (a.hard || []).includes("risk")) g.push("risk");
  if (seen && a.power === "less") g.push("power");
  if (a.records === "yes") g.push("records");
  if (!duty.who) g.push("owner");
  return g;
}
var GAPS = {
  unclear: "The text does not say what a breach is.",
  tell: "The text does not say whom to tell.",
  slow: "A breach could go unseen for a month or longer.",
  risk: "Speaking up could harm the person who notices.",
  power: "The person who would notice has less power than the one who must do it.",
  records: "Noticing would need new records about people.",
  owner: "The text does not say who must do it."
};
var HARMS = new RegExp(`\\b(?:${HARM.join("|").replace(/ /g, "\\s")})\\b(?! of (?:the |our |this |its |their |your )?(?:[\\w-]+ )?(?:funds?|licen[cs]es?|platforms?|positions?|power|privileges?|rules?|services?|systems?|trust)\\b)`, "i");
var aboutHarm = (d) => HARMS.test([d.lead, d.quote, ...d.topics || []].filter(Boolean).join(" "));
var FIXES = {
  line: "Put the line that you wrote under the rule.",
  define: "Say what counts as a breach. Give a time, a number or an example.",
  gentle: "Do not start records about people. Let the one who must do it say when it is done, or leave it to trust on purpose.",
  say: "Let the one who must do it say when it is done, in a place that the others already read.",
  sayWho: "Say who does it. That person says when it is done, in a place that the others already read.",
  place: "Say whom people can tell when they know of a breach. Or leave it to trust, on purpose.",
  look: "Agree on one date when someone checks. A shared reminder is enough.",
  safe: "Let people raise it with someone who does not depend on the one who must do it.",
  tell: "Add one line that says whom to tell.",
  sooner: "Put an earlier check into the calendar.",
  assign: "Say who must do it.",
  harm: "This rule protects people from harm. Say whom they can tell in confidence. Ask people who are trained for such cases.",
  fine: "No change needed.",
  trust: "Keep the reason next to the duty. Read it again at the next review.",
  open: "Choose an answer first."
};
function fixOf(duty, a) {
  const r = resultOf(a);
  const g = gapsOf(duty, a);
  if (r === "open") return "open";
  if (r !== "unclear" && aboutHarm(duty)) return !(a.tell || "").trim() ? "harm" : closes(a) ? "line" : r === "would" ? "fine" : "harm";
  if (r === "trust") return "trust";
  if (closes(a)) return "line";
  if (r === "unclear") return "define";
  if (g.includes("records") && r !== "would") return "gentle";
  if (r === "owner" || r === "none") return duty.kind === "not" ? "place" : duty.who ? "say" : "sayWho";
  if (r === "could") return g.includes("risk") ? "safe" : "look";
  if (g.includes("risk")) return "safe";
  if (g.includes("tell")) return "tell";
  if (g.includes("slow")) return "sooner";
  if (g.includes("owner")) return "assign";
  return "fine";
}
var end = (s) => /[.!?]$/.test(s) ? s : s + ".";
var cap = (s) => s ? s[0].toUpperCase() + s.slice(1) : s;
var low = (s) => /^(?:The|A|An|Any|Every|Each|Someone|Whoever|Everyone|Other|All|Next|Our|People|Members|Neighbours|Guests|Tenants|It|No|Nothing|Something|They)\b/.test(s) ? s[0].toLowerCase() + s.slice(1) : s;
function lineOf(duty, a) {
  const r = resultOf(a);
  const t = (s) => (s || "").trim().replace(/[.;,\s]+$/, "");
  if (r === "trust") return `Observed by: left to trust, on purpose.${t(a.trustWhy) ? " " + end(cap(t(a.trustWhy))) : ""}`;
  const who = low(t(observerIn(a)));
  if (r === "open" || !who) return "";
  const soon = (SOON.find(([k]) => k === a.soon) || [])[1];
  const when = a.soon && !["later", "unknown"].includes(a.soon) && !dated(who) ? `, ${soon}` : "";
  const sign = t(a.sign) ? ` They would see: ${end(low(t(a.sign)))}` : "";
  const tell = a.tellSaid !== "no" && t(a.tell) ? ` Tell: ${end(low(t(a.tell)))}` : "";
  const look = r === "could" && !dated(who) && !/\b(?:if|when|at an?|on (?:its|their)|at any time)\b/i.test(who) ? ", if they check" : "";
  return `Observed by: ${who}${look}${when}.${sign}${tell}`;
}
var hasObserver = (a) => resultOf(a) === "would" || closes(a);
function reviewDuty(duty, answers) {
  const a = { ...blankAnswers(), ...answers || {} };
  const result = resultOf(a);
  const gaps2 = gapsOf(duty, a);
  const fix = fixOf(duty, a);
  return { result, label: RESULTS[result].label, gaps: gaps2, reasons: gaps2.filter((k) => k !== "unclear").map((k) => GAPS[k]), fix, fixText: FIXES[fix], line: lineOf(duty, a) };
}
function sidesOf(duties, answers, power = {}) {
  const map = /* @__PURE__ */ new Map();
  for (const d of duties) {
    const key = sideKey(d.who) || "";
    if (!map.has(key)) map.set(key, { key, label: d.who || "Not stated", power: power[key] || "", total: 0, weaker: 0, counts: Object.fromEntries(RESULT_ORDER.map((r) => [r, 0])) });
    const s = map.get(key);
    if (d.who && d.who.length < s.label.length) s.label = d.who;
    s.total++;
    s.counts[resultOf(answers[d.id])]++;
    if (gapsOf(d, { ...blankAnswers(), ...answers[d.id] || {} }).includes("power")) s.weaker++;
  }
  const rank = (s) => ["more", "less"].indexOf(s.power) + 1 || 3;
  return [...map.values()].sort((x, y) => rank(x) - rank(y) || y.total - x.total || x.key.localeCompare(y.key));
}
var MIN_COMPARE = 5;
function compareSides(sides) {
  const sum = (p) => sides.filter((s) => s.power === p).reduce((a, s) => ({ n: a.n + s.total - s.counts.open - s.counts.trust, seen: a.seen + s.counts.would, any: a.any + s.total }), { n: 0, seen: 0, any: 0 });
  const more2 = sum("more"), less = sum("less");
  if (sides.length < 2) return { state: "missing", more: more2, less, text: "Only one side has duties here, so there is no comparison." };
  if (!more2.any || !less.any) return { state: "missing", more: more2, less, text: "Choose one side with more power and one with less to compare them." };
  const count = (s, name) => `Side with ${name} power: ${s.seen} of ${s.n} duties would be seen anyway.`;
  const facts = `${count(less, "less")} ${count(more2, "more")}`;
  if (more2.n < MIN_COMPARE || less.n < MIN_COMPARE) return { state: "few", more: more2, less, text: `${facts} There are too few duties to compare the two.` };
  const state = (l, m) => {
    const gap = l / less.n - m / more2.n;
    return gap >= 0.2 ? "less" : gap <= -0.2 ? "more" : "even";
  };
  const now = state(less.seen, more2.seen);
  const inside = (x, n) => Math.min(n, Math.max(0, x));
  const close = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => state(inside(less.seen + i, less.n), inside(more2.seen + j, more2.n)) !== now);
  const verdict = { less: "The side with less power is watched more closely.", more: "The side with more power is watched more closely.", even: "The two sides are watched about equally." }[now];
  return { state: now, close, more: more2, less, text: `${facts} ${verdict}${close ? " This is close: one different answer would change it." : ""}` };
}
function summaryOf(duties, answers) {
  const counts = Object.fromEntries(RESULT_ORDER.map((r) => [r, 0]));
  for (const d of duties) counts[resultOf(answers[d.id])]++;
  return { total: duties.length, answered: duties.length - counts.open, counts };
}
var LIMITS = [
  "This tool does not say whether a rule is legal, fair or obeyed.",
  "It finds duties by their wording. It misses some and finds some that are not duties. A person confirms each one.",
  "The marks are the judgement of the people who made them. Another group may choose other marks."
];

// src/signs.mjs
var MONEY = "$£€¥₹₩₽₺₪฿";
var SPARE = /[\u00AD\u200B-\u200F\u2060\uFEFF]/g;
var ONE_SIGN = [
  [/\u00B5/g, "μ"],
  [/＞/g, ">"],
  [/＜/g, "<"],
  [/％/g, "%"],
  [/>=|=>|⩾|≧/g, "≥"],
  [/<=|=<|⩽|≦/g, "≤"],
  [/!=|<>/g, "≠"],
  [/\+\/[-−–]/g, "±"],
  [/\b(?:per ?cent|pct)\b/gi, "%"],
  [/\bper ?mill?e?\b/gi, "‰"],
  [/\s*&\s*/g, " and "],
  [/\bUSD ?(?=\d)/g, "US$$"],
  [/(\d[\d.,]*) ?USD\b/g, "US$$$1"],
  [/\bEUR ?(?=\d)/g, "€"],
  [/(\d(?:[\d.,]*\d)?) ?(?:EUR|euros?)\b/gi, "€$1"],
  [/\bGBP ?(?=\d)/g, "£"],
  [/(\d(?:[\d.,]*\d)?) ?GBP\b/g, "£$1"],
  // “500 €” is “€500”.
  [new RegExp("(\\d(?:[\\d.,]*\\d)?) ?(\\p{Sc})(?! ?\\d)", "gu"), "$2$1"],
  // A line between two numbers is a range. In front of a number, it is a minus.
  [/(\d) ?− ?(?=\d)/g, "$1-"],
  [new RegExp("(?<!\\d )(?<![\\p{L}\\p{N}\\p{M}.)%’'°])[-–‑](?=\\p{Sc}?\\d)", "gu"), "−"],
  [/\b(\d{1,2})\/(\d{1,2})\b(?![/\d])/g, "$1 ÷ $2"]
];
var feet = (t) => t.replace(/(\d)(['’"”])(?![\p{L}\p{N}])/gu, (all, d, q, at) => {
  const one = /['’]/.test(q), open = (t.slice(0, at).match(one ? /(?:^|[\s(])[‘'’]/g : /["“”]/g) || []).length;
  return (one ? open : open % 2) ? all : d + (one ? "′" : "″");
});
var UNIT2 = /(\d ?)(?:([mM])(Wh?|VA?|Ah?|g|[lL]|m|Hz|Pa|J|[bB](?:ps|it)?|Bq|Sv|mol|s|N|Gy|T)?|([kKgGtT]i?)([bB](?:ps|it)?))(?![\p{L}\p{N}])/gu;
var capitals = (t) => t.replace(UNIT2, (all, n, m, rest = "", big, bits = "") => `${n}${m ? (m === "M" ? "^" : "") + m : big}${(rest || bits).replace(/^B(?!q)/, "^B")}`);
var NAME2 = "[\\p{L}\\p{N}](?:[\\p{L}\\p{N}-]{0,61}[\\p{L}\\p{N}])?";
var REST = '[^\\s<>"“”«»]';
var ENDING = "com|org|net|edu|gov|int|mil|info|example|eu|uk|us|ca|au|nz|de|at|ch|fr|be|nl|lu|es|it|pt|ie|dk|se|no|fi|is|pl|cz|sk|hu|gr|ro|bg|hr|si|ee|lv|lt|tr|ua|il|in|jp|kr|cn|hk|tw|sg|my|id|ph|th|vn|br|ar|cl|mx|co|za|ke|ng|gh|eg|io|ai|app|dev|me|tv";
var small2 = (t) => t.toLowerCase();
var link = (t) => t.replace(/^[^/?#]*(?:\/\/[^/?#]*)?/, small2);
var phone = (t) => t.replace(/[^+\d]/g, "");
var KINDS = [
  [new RegExp(`(?<![\\p{L}\\p{N}])(?:(?:https?|ftp):\\/\\/|www\\.)${REST}{1,4000}`, "giu"), link],
  [/(?<![\p{L}\p{N}])tel:\+?[\d().-]{5,}/giu, phone],
  [new RegExp(`(?<![\\p{L}\\p{N}])(?:mailto:)?[\\p{L}\\p{N}][\\p{L}\\p{N}._%+'’-]{0,63}@${NAME2}(?:\\.${NAME2}){1,8}`, "giu"), (t) => small2(t).replace(/^mailto:/, "")],
  [new RegExp(`(?<![\\p{L}\\p{N}@./_-])(?:${NAME2}\\.){1,8}(?:${ENDING})(?![\\p{L}\\p{N}-]|\\.[\\p{L}\\p{N}])(?:[/?#]${REST}{0,4000})?`, "gu"), link],
  [/(?<![\p{L}\p{N}@])[\p{L}\p{N}~][\p{L}\p{N}_.\/~-]{0,200}\.(?:pdf|docx?|odt|rtf|xlsx?|ods|csv|tsv|pptx?|txt|md|html?|json|ya?ml|xml|zip|png|jpe?g)(?![\p{L}\p{N}])/giu, small2],
  [new RegExp(`(?<![^\\s(“"'‘])~?\\/[\\p{L}\\p{N}_.~-]{0,200}[\\d_./-]${REST}{0,1000}`, "gu"), (t) => t],
  [new RegExp("(?<![\\p{L}\\p{N}/&#@])[#@]\\p{L}[\\p{L}\\p{N}_.-]{0,100}", "gu"), small2],
  [/\+\d[\d\s().\/-]{6,24}\d/g, phone]
];
var inner = (t) => {
  const n = (r) => (t.match(r) || []).length, open = n(/[([{]/g);
  let shut = n(/[)\]}]/g), end2 = t.length;
  for (; end2; end2--) {
    const c = t[end2 - 1];
    if (/[)\]}]/.test(c) && shut > open) shut--;
    else if (!/[.,;:!?'’‘*]/.test(c)) break;
  }
  return t.slice(0, end2);
};
function places(t) {
  const out = [];
  for (const [pattern, form] of KINDS) for (const m of t.matchAll(pattern)) {
    const words2 = inner(m[0]), at = m.index, end2 = at + words2.length;
    if (words2 && !new RegExp("^[\\d.]+\\p{L}+$", "u").test(words2) && !out.some((x) => at < x.end && x.at < end2)) out.push({ at, end: end2, words: words2, key: form(words2) });
  }
  return out.sort((a, b) => a.at - b.at);
}
function instead(t, put) {
  let out = "", at = 0;
  for (const x of places(t)) {
    out += t.slice(at, x.at) + put(x);
    at = x.end;
  }
  return out + t.slice(at);
}
var LETTERS = "ghijklmnop";
var oneWord = (key) => ` zz${[...key].map((c) => c.codePointAt(0).toString(16).replace(/\d/g, (d) => LETTERS[d])).join("z")} `;
var asWritten = (w, t) => places(t).find((x) => oneWord(x.key).trim() === w)?.words;
var ONE2 = "(?:\\p{L}|[ivx]{1,5})";
var LINE = "[-–—‑‒−]";
var JOINTS = [[/(?<=\d) ?[-–—‑‒−] ?(?=\d)/g, " ⇔ "], [/(?<=\d)\.(?=\d)/g, " ∙ "], [/(?<=\d) ?\/ ?(?=\d)/g, " ∕ "], [/(?<=\d):(?=\d)/g, " ∶ "], [new RegExp("(?<=[\\d)]|\\d\\p{L}) ?\\((?=(?:\\d{1,3}|\\p{L}|[ivx]{1,5})\\))", "giu"), " ¶ "], [new RegExp("(?<=\\d)\\.(?=\\p{L}(?![\\p{L}\\p{N}]))", "gu"), " ∙ "], [new RegExp("(?<=\\d)-(?=\\p{L}(?![\\p{L}\\p{N}-]))", "gu"), " ⇔ "], [new RegExp(`(?<=(?<![\\p{L}\\p{N}'’])${ONE2}\\)?) ?${LINE} ?(?=\\(?${ONE2}(?![\\p{L}\\p{N}'’]))`, "giu"), " ⇔ "]];
var joints = (t) => JOINTS.reduce((x, [from, to]) => x.replace(from, to), t);
var codes = (t) => t.replace(new RegExp("(?<![\\p{L}\\p{N}])(\\p{Lu}{1,4})([-–.\\/_])(?=\\d)", "gu"), (all, a, sign) => `${a} ${{ ".": "∙", "/": "∕", _: "‗" }[sign] || "⇔"} `);
var signs = (t) => capitals(feet(ONE_SIGN.reduce((x, [from, to]) => x.replace(from, to), codes(instead(t.normalize("NFC").replace(SPARE, ""), (x) => oneWord(x.key))))));
var POINTS = /[\s.,;:!?¡¿…'’‘‚‛"“”„‟«»‹›()[\]{}*_`|•▪●·\\/–—‐‑-]+/g;
var bareSigns = (t) => t.toLowerCase().replace(POINTS, " ").replace(new RegExp("(\\d)(?=\\p{L})", "gu"), "$1 ").replace(/[^\p{L}\p{M}\p{N}\s]/gu, " $& ").replace(/\s+/g, " ").trim();
var MARK = { ",": "comma", ";": "semicolon", ":": "colon", "(": "bracket", ")": "bracket", '"': "quotation mark", "'": "apostrophe", "-": "hyphen", "–": "dash", "/": "slash", "?": "question mark" };
var quoted = (t) => t.replace(/[“”„‟«»″]/g, '"').replace(new RegExp(`(?<![\\p{L}\\p{N}])[‘’‚‛‹›'](?=[\\p{L}\\p{N}])([^"‘’‚‛‹›'\\n]{1,200}(?:(?<=[\\p{L}])[‘’'](?=\\p{L})[^"‘’‚‛‹›'\\n]{1,200})*)[‘’‚‛‹›'](?![\\p{L}\\p{N}])`, "gu"), '"$1"').replace(/[‘’‚‛‹›`´]/g, "'");
var inGap = (g) => [...g.replace(/[[{]/g, "(").replace(/[\]}]/g, ")").replace(/\s+[-–—‐‑]+|[-–—‐‑]+\s+|—+/g, " D ").replace(/[–‐‑]/g, "-").replace(/D/g, "–")].filter((c) => MARK[c]).sort().join("");
function gaps(t) {
  const x = quoted(t).toLowerCase().replace(new RegExp("(\\d)(?=\\p{L})", "gu"), "$1 ").replace(/[^\p{L}\p{M}\p{N}\s.,;:!?¡¿…'"()[\]{}*_`|•▪●·\\/–—‐‑-]/gu, " $& "), words2 = [], marks = [];
  let at = 0;
  for (const m of x.matchAll(/[^\s.,;:!?¡¿…'"()[\]{}*_`|•▪●·\\/–—‐‑-]+/gu)) {
    marks.push(inGap(x.slice(at, m.index)));
    words2.push(m[0]);
    at = m.index + m[0].length;
  }
  marks.push(inGap(x.slice(at)).replace(/[,;:–-]/g, ""));
  return { words: words2, marks };
}
var markKey = (t) => gaps(t).marks.join(" ");
function markNote(was, text, show = (w) => w) {
  const a = gaps(was), b = gaps(text), out = [], left = (x, y) => [...y].reduce((t2, c) => t2.replace(c, ""), x), an = (c) => `${c === "'" ? "an" : "a"} ${MARK[c]}`;
  if (a.words.length !== b.words.length) return "Only the punctuation changed.";
  a.marks.forEach((m, i) => {
    if (m === b.marks[i]) return;
    const gone = left(m, b.marks[i]), now = left(b.marks[i], m), opens = (c) => c === "(" || !i, where = (c) => opens(c) ? `before “${show(b.words[i] ?? b.words[i - 1])}”` : `after “${show(b.words[i - 1])}”`;
    if (gone.length === 1 && now.length === 1 && opens(gone) === opens(now)) {
      out.push(`${where(now)}, ${an(gone)} became ${an(now)}`);
      return;
    }
    for (const c of now) out.push(`${an(c)} is new ${where(c)}`);
    for (const c of gone) out.push(`${an(c)} is gone ${where(c)}`);
  });
  if (!out.length) return "";
  const rest = out.length - 3, t = out.slice(0, 3).join(". ") + (rest > 0 ? `. ${rest} more` : "");
  return `${t.replace(/(^|\. )([a-z])/g, (_, dot, c) => dot + c.toUpperCase())}.`;
}
function bracketNote(was, text) {
  const read2 = (t) => [...t.matchAll(/[([{]([^()[\]{}]{3,300})[)\]}]/gu)].map((m) => m[1].trim()).filter((x) => /\s/.test(x)), form = (x) => bareSigns(signs(x));
  const a = read2(was), b = read2(text), gone = a.filter((x) => !b.some((y) => form(y) === form(x))), now = b.filter((x) => !a.some((y) => form(y) === form(x)));
  if (![...gone, ...now].some((x) => /,|\b(?:and|or|nor)\b/i.test(x))) return "";
  const say3 = gone.length && now.length ? `“(${gone[0]})” became “(${now[0]})”` : gone.length ? `they are gone around “${gone[0]}”` : `they are new around “${now[0]}”`;
  return `Check the brackets: ${say3}. They show which words belong together.`;
}
var QUANTITY = new RegExp(`(?:(?:[<>≤≥≠≈~±+=−–-]|>=|<=|!=|US|[${MONEY}]|\\b(?:USD|EUR|GBP)\\b) ?)*\\d+(?:[.,:/]\\d+)*(?: ?(?:%|‰|[${MONEY}]|°(?: ?[CF]\\b)?|[′″+]|per ?cent\\b|per ?mille?\\b|(?:USD|EUR|GBP|euros?)\\b|(?:[mM](?:Wh?|VA?|Ah?|g|[lL]|m|Hz|Pa|J|Bq|Sv|mol|s|N|Gy|T)?|(?:[kKmMgGtT]i?)?[bB](?:ps|it)?)(?![\\p{L}\\p{N}])))*`, "gu");
var quantities = (t) => [...t.matchAll(QUANTITY)].map((m) => ({ words: m[0].trim(), key: bareSigns(signs(m[0])).replace(/\d+/g, "#").replace(/# (?=#)/g, "") }));
var only = (key, set) => [...key].filter((c) => set.includes(c)).join("");
var RATHER = "<>≤≥≠≈~±+=−÷×^%‰°" + MONEY;
var unitOf = (t) => only(signs(t), MONEY + "%‰°′″");
function placeNote(was, text) {
  const a = places(was), b = places(text), gone = a.find((x) => !b.some((y) => y.key === x.key)), now = b.find((y) => !a.some((x) => x.key === y.key));
  return gone && now ? `Check the address: “${gone.words}” became “${now.words}”.` : "";
}
var GROUP = new RegExp("\\d+(?:\\p{L}(?!\\p{L}))?(?:(?:(?: ?[-–—‑‒−/] ?|[.:]|[,;] ?)\\(?| ?\\()(?:\\d+(?:\\p{L}(?!\\p{L}))?|\\p{L}(?![\\p{L}\\p{N}])|[ivx]{1,5}(?=\\)))\\)?)*", "gu");
var LETTER_GROUP = new RegExp(`(?<![\\p{L}\\p{N}'’(])\\(?${ONE2}\\)?(?:(?: ?${LINE} ?|[,;] ?)\\(?${ONE2}(?![\\p{L}\\p{N}'’])\\)?)+`, "giu");
function numberNote(was, text) {
  const read2 = (t) => [GROUP, LETTER_GROUP].flatMap((r) => [...instead(t, () => " ").matchAll(r)]).map((m) => ({ words: m[0].trim(), key: bareSigns(joints(signs(m[0]).toLowerCase())), digits: bareSigns(m[0]) }));
  const b = read2(text), a = read2(was).filter((x) => {
    const k = b.findIndex((y) => y.key === x.key);
    if (k >= 0) b.splice(k, 1);
    return k < 0;
  });
  for (const x of a) {
    const y = b.find((z) => z.digits === x.digits);
    if (y) return `Check the ${/\d/.test(x.digits) ? "numbers" : "letters"}: “${x.words}” became “${y.words}”.`;
  }
  return "";
}
function signNote(before, after) {
  const [was, text] = [before, after].map((t) => instead(t, () => " ").replace(/(?<=\d) ?[-–—‑‒] ?(?=\d)/g, ", "));
  const b = quantities(text), a = quantities(was).filter((x2) => {
    const k = b.findIndex((y2) => y2.key === x2.key);
    if (k >= 0) b.splice(k, 1);
    return k < 0;
  }), [x, y] = [a[0], b[0]];
  if (x && y) {
    const other = (set) => only(x.key, set) !== only(y.key, set), what = other(MONEY) || /\bus\b/.test(x.key) !== /\bus\b/.test(y.key) ? "currency" : other("<>≤≥≠≈~±+=−÷") ? "sign" : "unit";
    return `Check the ${what}: “${x.words}” became “${y.words}”.`;
  }
  const loose = (t) => only(signs(t.replace(QUANTITY, " ")), RATHER);
  return loose(was) === loose(text) ? "" : "Check the signs. At least one of them is different.";
}

// src/compare.mjs
var STOP = new Set("a an the of to in on at for and or by with as is are be been it its this that their his her them they which who any each every all if from under shall must will may not should has have had need needs required requires expected encouraged asked obliged please always never try".split(" "));
var NUMERAL = /^(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fourteen|fifteen|twenty|thirty|sixty|ninety)$/;
var TELL = /^(?:publish|post|report|share|announce|disclose|release|inform|tell|notify|send)(?:s|es|d|ed|ing)?$/;
var word = (w) => NUMERAL.test(w) ? "#" : TELL.test(w) ? "tell" : w === "person" ? "people" : w.replace(/(?:ing|ed|es|s)$/, "");
var words = (s) => longForm(clean(s)).toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter((w) => w && !STOP.has(w)).map(word);
var counted = /* @__PURE__ */ new Map();
function wordCount(text) {
  let c = counted.get(text);
  if (c) return c;
  const w = words(text), m = /* @__PURE__ */ new Map();
  let n = 0;
  for (let i = 0; i < w.length; i++) for (const k of [w[i], i ? w[i - 1] + " " + w[i] : null]) if (k) {
    m.set(k, (m.get(k) || 0) + 1);
    n++;
  }
  if (counted.size > 5e3) counted.clear();
  counted.set(text, c = { m, n });
  return c;
}
function likeness(a, b, least = 0) {
  let x = wordCount(a), y = wordCount(b);
  if (!x.n || !y.n) return 0;
  if (x.n > y.n) [x, y] = [y, x];
  if (2 * x.n / (x.n + y.n) < least) return 0;
  let common = 0;
  for (const [k, v] of x.m) common += Math.min(v, y.m.get(k) || 0);
  return 2 * common / (x.n + y.n);
}
function covered(a, b) {
  const x = new Set(words(a)), y = new Set(words(b));
  if (x.size < 4) return 0;
  let n = 0;
  for (const w of x) if (y.has(w)) n++;
  return n / x.size;
}
var bare = (d) => (d.lead ? d.lead.replace(/:$/, "") + " " : "") + d.quote;
var ready = (t) => joints(oneForm(signs(longForm(clean(t))).toLowerCase()));
var plain = (t) => bareSigns(ready(t));
var pointed = (t) => markKey(ready(t));
var pointNote = (was, now) => markNote(ready(was), ready(now), (w) => {
  const m = asWritten(w, `${now} ${was}`) ? [asWritten(w, `${now} ${was}`)] : (now + " " + was).match(new RegExp(`(?<![\\p{L}\\p{N}])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`, "iu"));
  return m ? m[0] : w;
});
var full = (d) => bare(d) + (d.topics?.length ? " " + d.topics.join(" ") : "");
var core = (d) => (d.vague || []).reduce((t, w) => t.replace(new RegExp(`\\b${w}\\b`, "ig"), " "), d.time ? full(d).replace(d.time, " ") : full(d));
var forms = (d) => ({ bare: bare(d), full: full(d), plain: plain(full(d)), marks: pointed(full(d)), core: core(d), section: sectionKey(d.section), topics: Boolean(d.topics?.length) });
var pairScore = (a, b) => Math.max(likeness(a.full, b.full, CHANGED), Math.min(0.96, likeness(a.core, b.core, CHANGED)), a.topics || b.topics ? likeness(a.bare, b.bare, CHANGED) : 0);
var CHANGED = 0.55;
var SIMILAR = 0.6;
var asDocs = (x) => typeof x === "string" ? [{ name: "", text: x }] : Array.isArray(x) ? x : [x];
var tokens = (t) => [...t.matchAll(/(\s*)([\p{L}\p{N}]+(?:[’'.,:-][\p{L}\p{N}]+)*|[^\s\p{L}\p{N}])/gu)].map((m, i, all) => ({ t: m[2], gap: m[1] !== "", at: m.index + m[1].length, end: m.index + m[0].length, key: signs((i && /^\d/.test(all[i - 1][2]) ? "1 " : "") + m[2]).toLowerCase() }));
var SMALL = /^(?:a|an|the|of|to|and|or|in|on|for|is|are|be|it|,)$/i;
function stepsOf(a, b) {
  const x = tokens(a), y = tokens(b), n = x.length, m = y.length, same = (i, j) => x[i].key === y[j].key || x[i].t.toLowerCase() === y[j].t.toLowerCase() && !/\^/.test(x[i].key + y[j].key);
  const t = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) t[i][j] = same(i, j) ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
  const steps = [];
  for (let i = 0, j = 0; i < n || j < m; ) {
    if (i < n && j < m && same(i, j)) steps.push({ type: "same", old: x[i++], now: y[j++] });
    else if (i < n && (j === m || t[i + 1][j] >= t[i][j + 1])) steps.push({ type: "gone", old: x[i++] });
    else steps.push({ type: "new", now: y[j++] });
  }
  return steps;
}
var joined = (steps) => {
  steps.forEach((s, k) => {
    if (s.type === "same" && SMALL.test(s.now.t) && steps[k - 1] && steps[k + 1] && ![steps[k - 1].type, steps[k + 1].type].includes("same") && steps[k - 1].type !== steps[k + 1].type) s.type = "both";
  });
  return steps;
};
function wordDiff(a, b) {
  const steps = joined(stepsOf(a, b));
  const parts2 = [], join = (list2) => list2.map((w, k) => (k && w.gap ? " " : "") + w.t).join("");
  for (let k = 0; k < steps.length; ) {
    let e = k;
    const still = steps[k].type === "same";
    while (e < steps.length && steps[e].type === "same" === still) e++;
    const run = steps.slice(k, e), gone = run.filter((s) => s.old).map((s) => s.old), now = run.filter((s) => s.now).map((s) => s.now);
    if (still) parts2.push({ type: "same", text: join(now), gap: now[0].gap });
    else {
      if (gone.length) parts2.push({ type: "gone", text: join(gone), gap: gone[0].gap, alone: !now.length });
      if (now.length) parts2.push({ type: "new", text: join(now), gap: now[0].gap || !!gone.length, alone: !gone.length });
    }
    k = e;
  }
  return parts2;
}
var MONTHS = "january february march april may june july august september october november december".split(" ");
var MONTH_NAMES = `${MONTHS.join("|")}|jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec`;
var COUNT = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fourteen: 14, fifteen: 15, twenty: 20, thirty: 30, sixty: 60, ninety: 90 };
var PARTS = { "half an": 0.5, "half a": 0.5, "a quarter of an": 0.25, "three quarters of an": 0.75, "one and a half": 1.5, "two and a half": 2.5, "three and a half": 3.5 };
var N = `(\\d+(?:[.,]\\d+)*|${[...Object.keys(PARTS), ...Object.keys(COUNT)].join("|")})(?: \\(\\d+\\))?`;
var DAYS = { minute: 1 / 1440, min: 1 / 1440, hour: 1 / 24, hr: 1 / 24, h: 1 / 24, day: 1, weekday: 1, morning: 1, evening: 1, night: 1, monday: 7, tuesday: 7, wednesday: 7, thursday: 7, friday: 7, saturday: 7, sunday: 7, weekend: 7, week: 7, fortnight: 14, month: 1, quarter: 3, year: 12 };
var U = `((?:working |business |calendar |school |clear |full )?(?:${Object.keys(DAYS).join("|")})(?:s? and (?:a half|a quarter|three quarters|(?:\\d+|five|ten|fifteen|twenty|thirty) min(?:ute)?s?)(?![-\\w]))?)s?`;
var num = (w) => PARTS[w.toLowerCase()] ?? COUNT[w.toLowerCase()] ?? Number(w.replace(/,(?=\d{3}\b)/g, "").replace(",", "."));
var KIND = (unit) => /\b(?:month|quarter|year)/i.test(unit) ? "month" : /^school/i.test(unit) ? "school" : /^(?:working|business)|weekday/i.test(unit) ? "work" : "day";
var REST2 = { "a half": 0.5, "a quarter": 0.25, "three quarters": 0.75 };
var span = (n, unit) => {
  const [, own, rest] = unit.match(/^(.*?)(?:s? and (a half|a quarter|three quarters|\S+ min(?:ute)?s?))?$/i), u = own.toLowerCase().split(" ").pop(), kind = KIND(own), clock = /^(?:hour|hr|h|minute|min)$/.test(u);
  const more2 = !rest ? 0 : REST2[rest.toLowerCase()] ?? (/^h/.test(u) ? num(rest.split(" ")[0]) / 60 : 0);
  return { kind, n: (num(n) + more2) * DAYS[u] * (kind === "work" && clock ? 3 : 1), clock };
};
var times = (x, by) => ({ ...x, n: x.n * by });
var LENGTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
function inDays({ kind, n, often }) {
  if (kind === "day") return [n, n];
  if (kind !== "month" && often) return [n * 1.4, n * 1.5];
  if (kind !== "month") return [n + 2 * Math.max(0, Math.floor((n - 1) / 5)), n + 2 * Math.ceil(n / 5) + (kind === "school" ? 50 : Math.ceil(n / 10))];
  const years = Math.floor(n / 12), months = Math.floor(n % 12), rest = n % 12 - months;
  const sums = LENGTHS.map((_, k) => LENGTHS.concat(LENGTHS).slice(k, k + months).reduce((a, b) => a + b, 0));
  return [years * 365 + Math.floor(years / 4) + Math.min(...sums) + rest * 28, years * 365 + Math.ceil(years / 4) + Math.max(...sums) + rest * 31];
}
function more(a, b) {
  if (typeof a === "number" && typeof b === "number") return Math.sign(b - a);
  if (typeof a === "number" || typeof b === "number") return NaN;
  if (a.kind === b.kind) return Math.abs(b.n - a.n) < 1e-6 * Math.max(a.n, b.n) ? 0 : Math.sign(b.n - a.n);
  const [x, y] = a.kind === "work" ? [a, b] : [b, a];
  if (x.kind === "work" && !x.clock && x.n === 1 && y.kind === "day" && y.clock && y.n * 24 >= 8 && y.n <= 4) return NaN;
  const [lo, hi] = inDays(a), [from, to] = inDays(b);
  return from > hi ? 1 : to < lo ? -1 : NaN;
}
var EVERY = { daily: [1, "day"], nightly: [1, "day"], weekly: [7, "day"], fortnightly: [14, "day"], "semi-monthly": [0.5, "month"], semimonthly: [0.5, "month"], monthly: [1, "month"], quarterly: [3, "month"], "half-yearly": [6, "month"], "semi-annually": [6, "month"], semiannually: [6, "month"], annually: [12, "month"], annual: [12, "month"], yearly: [12, "month"] };
var re = (text, open) => new RegExp(`\\b(?:${text})${open ? "(?!\\w)" : "\\b"}`, "i");
var CASH = `(?:(?:US)?[${MONEY}] ?|(?:EUR|GBP|USD|CHF) )?`;
var PART_OF = " ?(?:%|‰|per ?cent|per ?mille)";
var HELD = "\\b(?:must|shall|should|will|always) (?:be )?(?:keep|stay|remain|store|hold|maintain|kept|stored|held)\\b[^.;]{0,60}";
var READ = {
  limit: [[re(`(?:within|no later than|not later than) (?:the (?:next|first) )?${N} ${U}`), (m) => span(m[1], m[2])], [/\bin (?:the next )?(\d+|two|three|four|five|six|seven|ten) ((?:working )?(?:(?:minute|min|hour|hr|day|week|month)s?|h))\b/i, (m) => span(m[1], m[2].replace(/s$/, ""))], [/\b(?:immediately|at once|straight away|right away)\b/i, () => span("0", "day")], [/\bthe same (?:day|evening)\b/i, () => span("1", "day")], [/\bthe next (?:day|morning)\b/i, () => span("2", "day")]],
  often: [[re(`(once|twice|${N} times) (?:a|an|per|each|every|in a) ${U}`), (m) => times(span("1", m[3]), 1 / ({ once: 1, twice: 2 }[m[1].toLowerCase()] || num(m[2])))], [re(`(?:every|each) (other |second )?(?:${N} )?${U}`), (m) => times(span(m[2] || "1", m[3]), m[1] ? 2 : 1)], [re(`(${Object.keys(EVERY).join("|")})`), (m) => {
    const [n, kind] = EVERY[m[1].toLowerCase()];
    return { kind, n };
  }]],
  notice: [[re(`${N} ${U}[’']?(?:s[’']?)? (?:of )?(?:advance |written |prior )*(?:notice|before|in advance|ahead)`), (m) => span(m[1], m[2])]],
  least: [[re(`(?:at least|no fewer than|no less than|not fewer than|not less than|a minimum of) ${CASH}${N}(?: ${U}|${PART_OF})?`, 1), (m) => m[2] ? span(m[1], m[2]) : num(m[1])], [new RegExp(`(?<=${HELD})\\babove ${N}\\b`, "i"), (m) => num(m[1])]],
  most: [[re(`(?:not|never|no) [^.;]{0,40}?(?<w>(?:more|longer) than ${CASH}${N}(?: ${U}|${PART_OF})?)`, 1), (m) => m[3] ? span(m[2], m[3]) : num(m[2])], [new RegExp(`\\b(?:no more than|not more than|at most|a maximum of|up to|no longer than|not longer than|(?:not|never) exceed(?:ing)?) ${CASH}${N}(?: ${U}|${PART_OF})?`, "i"), (m) => m[2] ? span(m[1], m[2]) : num(m[1])], [new RegExp(`(?<=${HELD})\\b(?:below|under) ${N}\\b`, "i"), (m) => num(m[1])]],
  period: [[re(`for (?:at least |a minimum of )?${N} ${U}`), (m) => span(m[1], m[2])]],
  share: [[/\bunanim(?:ous(?:ly)?|ity)\b/i, () => 1], [/\bthree[- ]quarters?\b/i, () => 0.75], [/\btwo[- ]thirds?\b/i, () => 0.667], [/\b(\d+) ?(?:%|percent\b|per cent\b)/i, (m) => m[1] / 100], [/\bhalf\b/i, () => 0.5], [/\b(?:simple )?majority\b/i, () => 0.5]]
};
var measures = (kind, text) => {
  const out = [];
  for (const [r, value] of READ[kind]) for (const m of text.matchAll(new RegExp(r.source, "gi"))) if (!out.some((x) => m.index < x.end && x.at < m.index + m[0].length)) out.push({ at: m.index, end: m.index + m[0].length, value: kind === "often" ? { ...value(m), often: true } : value(m), words: m.groups?.w || m[0] });
  return out.sort((a, b) => a.at - b.at);
};
var couples = (a, b, was, text) => {
  const front = (list2, t) => list2.map((x, i) => t.slice(i ? list2[i - 1].end : 0, x.at)), f = front(a, was), g = front(b, text), pairs = [], mate = /* @__PURE__ */ new Map();
  f.forEach((x, i) => g.forEach((y, j) => pairs.push([likeness(x, y), i, j])));
  for (const [, i, j] of pairs.sort((p, q) => q[0] - p[0] || Math.abs(p[1] - p[2]) - Math.abs(q[1] - q[2]) || p[1] - q[1])) if (!mate.has(i) && ![...mate.values()].includes(j)) mate.set(i, j);
  return a.map((x, i) => [x, mate.has(i) ? b[mate.get(i)] : null]);
};
var became = (a, b) => `“${a.words}” became “${b.words}”.`;
var change = (a, b) => !b ? 0 : unitOf(a.words) === unitOf(b.words) ? more(a.value, b.value) : NaN;
var KINDS2 = ["limit", "often", "notice", "least", "most", "period"];
function unclearTime(was, text) {
  for (const kind of KINDS2) for (const [a, b] of couples(measures(kind, was), measures(kind, text), was, text)) {
    if (!b || !a.value.kind || !b.value.kind) continue;
    const way = more(a.value, b.value);
    if (way === 0 && !a.value.clock !== !b.value.clock) return `Check the time: ${became(a, b)} A day can also end at midnight.`;
    if (!Number.isNaN(way)) continue;
    return `Check the time: ${became(a, b)} ${[a.value, b.value].some((x) => ["work", "school"].includes(x.kind)) ? "Weekends and holidays make a difference." : /year|annual/i.test(a.words + b.words) ? "A year has 365 or 366 days." : "A month has 28 to 31 days."}`;
  }
  return "";
}
function swapped(was, text) {
  for (const [x, y] of [["least", "limit"], ["period", "limit"], ["limit", "least"], ["limit", "period"]]) for (const a of measures(x, was)) {
    if (!a.value.kind || measures(x, text).length) continue;
    const b = measures(y, text).find((z) => z.value.kind);
    if (!b || measures(y, was).length) continue;
    return `${became(a, b)} ${x === "limit" ? "The first one is a deadline, the second one a minimum" : "The first one is a minimum, the second one a deadline"}.`;
  }
  return "";
}
function firmer(was, text, ban) {
  const out = [], SAYS = { limit: ["The time limit is shorter", -1], often: ["It happens more often", -1], notice: ["The notice is longer", 1], least: ["The minimum is higher", 1], most: ["The limit is lower", -1], period: ["The period is longer", 1] };
  if (!ban) {
    for (const [kind, [says, way]] of Object.entries(SAYS)) for (const [a, b] of couples(measures(kind, was), measures(kind, text), was, text)) if (b && change(a, b) === way && !(kind === "often" && CEILING.test(was.slice(0, a.at))) && !out.some((x) => x.includes(a.words))) out.push(`${says}: ${became(a, b)}`);
  }
  return out.join(" ");
}
var LIMITING = /(?:\b(?:within|by|before|after|every|each|per|until|till|under|over|below|above|than|to|most|least|exceed(?:ing)?|maximum of|rules?|articles?|sections?|paragraphs?|clauses?|chapters?|annex|appendix|schedule|steps?|stages?|phases?|levels?|grades?|class|types?|versions?|rooms?|forms?|pages?|numbers?|no|aged?|at|from|between|in|on|or|and|next|first|last|once|less|a|an|the|half|the next|the first)|[-–/:.,#£€$¥₹₩₽₺₪฿\d]) *$/i;
var AMOUNT = new RegExp(`\\b(${Object.keys(COUNT).filter((w) => !/^(?:an?|one)$/.test(w)).join("|")}|\\d+(?:[.,]\\d+)*) (?!(?:am|pm|o[’']clock|per ?cent|percent|euros?|dollars?|pounds?|pence|cents?|francs?|eur|usd|gbp|chf|or|and|${MONTH_NAMES})\\b)([\\p{L}-]+)`, "giu");
var amounts = (d, t) => {
  const from = t.search(/\b(?:must|shall|should|will|need to|needs to|have to|has to|agrees? to)\b/i);
  return from < 0 ? [] : [...t.matchAll(AMOUNT)].filter((m) => m.index > from && !LIMITING.test(t.slice(0, m.index))).map((m) => ({ n: num(m[1]), noun: root(m[2].toLowerCase()), words: m[0] }));
};
var RAISE = new RegExp(`\\b(?:reduc|cut|lower|rais|increas|improv|rais)\\w*\\b[^.;]{0,80}?\\b(?<w>by ${N} ?(?:%|percent|per cent))`, "i");
var CASES = new RegExp(`\\b\\p{L}+s (?:of|lasting|with|worth) (?<w>(?:more than|over|at least) ${CASH}${N}(?: \\p{L}+)?)`, "iu");
function smaller(old, was, text) {
  if (old.kind === "not") return [];
  const why = [], rest = amounts(old, text);
  for (const a of amounts(old, was)) {
    const k = rest.findIndex((b2) => b2.noun === a.noun);
    if (k < 0) continue;
    const [b] = rest.splice(k, 1);
    if (b.n < a.n) why.push(`The number is smaller: ${became(a, b)}`);
  }
  const r = was.match(RAISE), q = text.match(RAISE);
  if (r && q && num(q[2]) < num(r[2])) why.push(`The number is smaller: ${became({ words: r.groups.w }, { words: q.groups.w })}`);
  const c = was.match(CASES), e = text.match(CASES);
  if (c && e && unitOf(c.groups.w) === unitOf(e.groups.w) && num(e[2]) > num(c[2])) why.push(`It covers fewer cases: ${became({ words: c.groups.w }, { words: e.groups.w })}`);
  return why;
}
var MO = `(${MONTH_NAMES})`;
var monthOf = (w) => MONTHS.findIndex((m) => m.startsWith(String(w).toLowerCase().slice(0, 3))) + 1;
var YEAR = (y) => y ? Number(y) + (String(y).length === 2 ? 2e3 : 0) : 0;
var REAL = ([, m, d]) => m >= 1 && m <= 12 && d >= 1 && d <= 31;
var DATES = [
  [new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)? (?:of )?${MO}\\b(?:\\.?,? (\\d{4}))?`, "i"), (m) => [[YEAR(m[3]), monthOf(m[2]), Number(m[1])]]],
  [new RegExp(`\\b${MO}\\.? (\\d{1,2})(?:st|nd|rd|th)?(?:,? (\\d{4}))?\\b(?! \\d)`, "i"), (m) => [[YEAR(m[3]), monthOf(m[1]), Number(m[2])]]],
  [/\b(\d{4})([-/.])(\d{1,2})\2(\d{1,2})\b/, (m) => [[YEAR(m[1]), Number(m[3]), Number(m[4])]]],
  [/\b(\d{1,2})\.(\d{1,2})\.(\d{4}|\d{2})\b/, (m) => [[YEAR(m[3]), Number(m[2]), Number(m[1])]]],
  [/\b(\d{1,2})([-/])(\d{1,2})\2(\d{4}|\d{2})\b/, (m) => [[YEAR(m[4]), Number(m[3]), Number(m[1])], [YEAR(m[4]), Number(m[1]), Number(m[3])]].filter((x, i, all) => REAL(x) && (!i || String(x) !== String(all[0])))],
  [new RegExp(`\\b(the end of )?${MO}\\.?,? (\\d{4})\\b`, "i"), (m) => [[YEAR(m[3]), monthOf(m[2]), m[1] ? new Date(Date.UTC(YEAR(m[3]), monthOf(m[2]), 0)).getUTCDate() : 31]], (m) => !m[1]],
  [/(?<=\b(?:by|before|until|till|from|in|of) )(the end of )?((?:19|20)\d\d)\b/i, (m) => [[YEAR(m[2]), 12, 31]], (m) => !m[1]]
];
var lastDay = (y, m) => new Date(Date.UTC(y || 2028, m, 0)).getUTCDate();
function datesIn(t) {
  const out = [];
  for (const [r, read2, vague] of DATES) for (const m of t.matchAll(new RegExp(r.source, "gi"))) {
    if (out.some((x) => m.index < x.end && x.at < m.index + m[0].length)) continue;
    const days = read2(m).filter(REAL), before = t.slice(0, m.index).toLowerCase(), until = /\b(?:until|till|through|up to)(?: and including)?(?: the end of)? $/.test(before);
    if (days.length) out.push({ at: m.index, end: m.index + m[0].length, year: days[0][0], days: days.map(([y, mo, d]) => y * 372 + (mo - 1) * 31 + d), iso: days.length === 1 && !vague?.(m) ? days[0].join(" ") : "", until, from: /\b(?:from|after|since|as of|starting(?: on)?) $/.test(before), missing: !vague && days.every(([y, mo, d]) => d > lastDay(y, mo)), words: m[0] });
  }
  return out.sort((a, b) => a.at - b.at);
}
var oneForm = (t) => {
  let out = "", at = 0;
  for (const d of datesIn(t)) if (d.iso) {
    out += t.slice(at, d.at) + d.iso;
    at = d.end;
  }
  return (out + t.slice(at)).replace(/(\d) ?(min|hr)s?\b(?:\.(?= \S))?/g, (_, n, u) => `${n} ${u === "min" ? "minutes" : "hours"}`).replace(/(\d) ?h\b(?:\.(?= \S))?/g, "$1 hours").replace(/(\d),(\d{1,2})(?= (?:minute|hour|day|week|month|year))/g, "$1.$2").replace(/\b(\d{1,2})\.(\d\d)(?= ?[ap]\.?m\b)/g, "$1:$2").replace(/\b(\d{1,2})(?::(\d\d))? ?([ap])\.?m\b\.?/g, (_, h, m, x) => `${Number(h) % 12 + (x === "p" ? 12 : 0)}:${m || "00"}`).replace(/(\d),(?=\d{3}\b)/g, "$1").replace(new RegExp(`\\b(${Object.keys(PARTS).join("|")}) (?=(?:hour|day|week|month|year)s?\\b)`, "g"), (_, w) => `${PARTS[w]} `).replace(new RegExp(`\\b(${Object.keys(COUNT).filter((w) => !/^(?:an?|one)$/.test(w)).join("|")})\\b`, "g"), (w) => COUNT[w]).replace(/\b(every|each|per) (?=(?:minute|hour|day|week|fortnight|month|quarter|year)\b)/g, "$1 1 ").replace(/\b(?:one|an?) (?=(?:minute|hour|day|week|fortnight|month|quarter|year)s?\b)/g, "1 ").replace(/\b(\d+) (hour|day|week|month|year)s? and (a half|a quarter|three quarters)\b(?![-\w])/g, (_, n, u, x) => `${Number(n) + REST2[x]} ${u}s`).replace(/(?<![\d.,])(\d+(?:\.\d+)?) (minute|hour|day|week|fortnight|month|quarter|year)(?:['’]s\b|s\b['’]?)?(?![\p{L}])/gu, (_, n, u) => `${Math.round(n * ({ hour: 60, week: 7, fortnight: 14, quarter: 3, year: 12 }[u] || 1) * 1e6) / 1e6} ${{ hour: "minute", week: "day", fortnight: "day", quarter: "month", year: "month" }[u] || u}`).replace(/^((?:at|in|on|after|before|during|if|when|within|every|each) [^,.;:]+), (.+?)([.!]?)$/, "$2 $1$3");
};
var undated = (t) => {
  let out = "", at = 0;
  for (const d of datesIn(t)) {
    out += t.slice(at, d.at) + " ";
    at = d.end;
  }
  return (out + t.slice(at)).replace(/\b(\d{1,2})\.(\d\d)(?= ?[ap]\.?m\b)/g, "$1:$2");
};
function dates(was, text, ban) {
  return couples(datesIn(was), datesIn(text), was, text).flatMap(([a, b]) => laterDate(a, b, ban));
}
function laterDate(a, b, ban) {
  if (!b || !a.year !== !b.year || a.missing || b.missing) return [];
  const apart = daysApart(a, b), later = apart[0];
  if (!apart.every((x) => x > 0) && !apart.every((x) => x < 0)) return [];
  const wantsLate = a.until || ban && !a.from;
  return (wantsLate ? later < 0 : later > 0) ? [`The date is ${later > 0 ? "later" : "earlier"}: ${became(a, b)}`] : [];
}
var daysApart = (a, b) => a.days.flatMap((x) => b.days.map((y) => y - x));
function unclearDate(was, text) {
  for (const [a, b] of couples(datesIn(was), datesIn(text), was, text)) {
    const none = b && a.words !== b.words && [b, a].find((d) => d.missing);
    if (none) return `Check the date: there is no “${none.words}”.`;
    if (!b || !a.year !== !b.year || a.words === b.words) continue;
    const apart = daysApart(a, b);
    if (apart.length > 1 && apart.includes(0)) return "Check the date format. The deadline may be the same.";
    if (apart.some((x) => x > 0) && apart.some((x) => x < 0)) return "Check the date format. The new date can be earlier or later.";
  }
  return "";
}
var FEW = "(?:board|committee|management|council|leadership|executive|chairs?|directors?|managers?|secretary|treasurer|trustees|organi[sz]ers|moderators)";
var SEEN = [[3, /\b(?:publicly|in public|open to the public|to the public|to everyone|for everyone|on (?:the|its|our|their) (?:public )?(?:website|web page|homepage)|online|public)\b/i], [2, new RegExp(`\\b(?:to|for|with|among) (?:all |the |our |its |every |each )*(?:members?|residents?|staff|employees|parents|tenants|users|volunteers|participants|students)\\b(?! of (?:the |our |its )?${FEW})`, "i")], [1, new RegExp(`\\b(?:internally|internal|in confidence|confidentially|confidential|privately|in private|(?:up)?on request|(?:to|for|with|among) (?:the |its |our |all )*(?:members? of (?:the |our |its )?)?${FEW}(?: members?)?)\\b`, "i")]];
var seenBy = (t) => {
  for (const [value, r] of SEEN) {
    const m = t.match(r);
    if (m) return { value, words: m[0] };
  }
  return null;
};
var TELLS = /\b(?:publish|post|report|share|announce|disclose|display|release|present|explain|make .{0,40}available|tell|inform|send|put)\w*\b/i;
function audience(was, text) {
  const a = seenBy(was), b = seenBy(text);
  return a && b && b.value < a.value && TELLS.test(was) ? [`Fewer people can see it: ${became(a, b)}`] : [];
}
var UNDONE = /\b(?:must|shall|should|will|may|can|could|do|does|to|is|are)(?: not|n[’']t| never)\b[^.;,]{0,20}?\b(?:fail|refus|neglect|omit|forget|miss|skip|delay|postpone)\w*\b/i;
var EITHER = /\b(?:unless|except|without|until|till|unanswered|unpaid|unresolved|open|pending|waiting)\b/i;
var CEILING = /\b(?:(?:more|less) (?:often|frequently|regularly) than|(?:no|not|never)(?: [\p{L}’'-]+){0,8} more than|oftener than|at most|no more than|not more than|up to|a maximum of|limit(?:s|ed)?\b[^.;]{0,60}? to)(?: about| only)?\s*$/iu;
var LOOK = "The timing changed. Check if it is a deadline or a restriction.";
var meaning = (ban, kind, was, m) => {
  const front = was.slice(0, m.at);
  if (UNDONE.test(front)) return 1;
  if (kind === "often") return CEILING.test(front) ? -1 : ban ? 0 : 1;
  return !ban ? 1 : EITHER.test(front) ? 0 : -1;
};
function timing(was, text) {
  let note = "";
  for (const kind of ["limit", "often"]) for (const [a, b] of couples(measures(kind, was), measures(kind, text), was, text)) {
    const d = change(a, b);
    if (!b || !d) {
      if (Number.isNaN(d)) return "";
      continue;
    }
    const m = meaning(true, kind, was, a);
    if (!m) return LOOK;
    if (m < 0 && d > 0) note ||= kind === "limit" ? `The ban covers more time: ${became(a, b)}` : `It may happen less often: ${became(a, b)}`;
  }
  return note;
}
function numbers(was, text, ban) {
  const why = [], both = (kind) => couples(measures(kind, was), measures(kind, text), was, text);
  const often = measures("often", was).length, notice = measures("notice", was).length;
  for (const [l0, l1] of both("limit")) {
    const m = meaning(ban, "limit", was, l0);
    if (m > 0 && change(l0, l1) > 0) why.push(`The time limit is longer: ${became(l0, l1)}`);
    if (m < 0 && change(l0, l1) < 0) why.push(`The ban covers less time: ${became(l0, l1)}`);
  }
  const counted2 = [];
  for (const [o0, o1] of both("often")) {
    const m = meaning(ban, "often", was, o0);
    if (o1) counted2.push(o0);
    if (m > 0 && change(o0, o1) > 0) why.push(`It happens less often: ${became(o0, o1)}`);
    if (m < 0 && change(o0, o1) < 0) why.push(`It may happen more often: ${became(o0, o1)}`);
  }
  for (const [n0, n1] of both("notice")) if (change(n0, n1) < 0) why.push(`The notice is shorter: ${became(n0, n1)}`);
  const cases = was.match(CASES)?.groups.w || "";
  if (!often && !notice) for (const [a0, a1] of both("least")) {
    if (cases && cases.includes(a0.words) || !a1 && swapped(was, text)) continue;
    if (!a1) why.push(`The minimum is gone: “${a0.words}”.`);
    else if (change(a0, a1) < 0) why.push(`The minimum is lower: ${became(a0, a1)}`);
  }
  for (const [m0, m1] of both("most")) {
    if (counted2.some((o) => o.at < m0.end && m0.at < o.end)) continue;
    if (!m1) why.push(`The limit is gone: “${m0.words}”.`);
    else if (change(m0, m1) > 0) why.push(`The limit is higher: ${became(m0, m1)}`);
  }
  for (const [p0, p1] of both("period")) if (change(p0, p1) < 0) why.push(`The period is shorter: ${became(p0, p1)}`);
  if (/\b(?:vot|major|quorum|consent|approv|agree|support|members)/i.test(was)) {
    for (const [s0, s1] of both("share")) if (s1 && s1.value < s0.value - 0.01) why.push(`A smaller share is enough: ${became(s0, s1)}`);
  }
  return why;
}
var TWO_MEANINGS = /\bbi-?(?:weekly|monthly|annual(?:ly)?)\b/i;
var rescheduled = (was, text) => {
  const a = longForm(was), b = longForm(text), before = measures("often", a).length > 0, after = measures("often", b).length > 0, two = TWO_MEANINGS.test(a) || TWO_MEANINGS.test(b);
  return two ? (before || TWO_MEANINGS.test(a)) && (after || dated(b)) && a.match(TWO_MEANINGS)?.[0] !== b.match(TWO_MEANINGS)?.[0] : before && !after && dated(b);
};
var CONDITION = /^[,(]? ?(?:if|unless|except|where|when|whenever|as far as|as long as|only (?:after|before|during|for|if|in|on|upon|when|where|with)|on request|upon request|subject to|provided|other than|apart from|save for|at (?:its|their|his|her|the) (?:\w+ )?discretion)\b/i;
var PLACE = /^[,(]? ?(?:with|within|without|for|during|in|inside|on|at|to|from|between|that|who|which|while|near|after|before|until|by|beyond|outside|of)\b/i;
var HALF = /^[,;(]? ?(?:and|or|then|by|within|before|after|at|on|in|to|with|for|from|every|each|once|twice|including|through|during|until|together|as well as)\b/i;
var phrase = (t) => {
  const x = t.replace(/^[\s,;:.(]+|[\s,;:.)]+$/g, "");
  return x.length > 90 ? x.slice(0, 88).replace(/\s+\S*$/, "") + " …" : x;
};
var SAME_BAN = /^(?:every|each|both|anywhere|anything|anyone|anybody|whatsoever|altogether|again|either|also|ever|other|their|under|strictly|please|always|that|this|these|those|such|your|with|from|into|onto|upon|over|and|nor|even|directly|indirectly|then)$/i;
function wording(was, text, ban) {
  const why = [], parts2 = wordDiff(was, text), long = (t) => (t.match(/[\p{L}\p{N}]+/gu) || []).length >= 2;
  for (const [k, p] of parts2.entries()) {
    if (ban && p.alone && p.type === "new" && /^[\p{L}-]{4,}$/u.test(p.text) && parts2[k + 1]?.type === "same" && !SAME_BAN.test(p.text)) why.push(`A new word limits it: “${p.text}”.`);
    if (!p.alone || !long(p.text) || /^[\s,;(]*at (?:the )?(?:very )?(?:most|least|latest|earliest)[\s,;)]*$/i.test(p.text)) continue;
    if (p.type === "new" && (CONDITION.test(p.text) || ban && PLACE.test(p.text))) why.push(`New words limit it: “${phrase(p.text)}”.`);
    if (p.type === "gone" && !CONDITION.test(p.text) && (ban ? /^[,;(]? ?(?:and|or|nor|including)\b/i : HALF).test(p.text)) why.push(`“${phrase(p.text)}” is gone.`);
  }
  return why;
}
var OPPOSITE = "One version forbids what the other one asks for.";
var turnedOf = (p) => Boolean(p.why?.includes(OPPOSITE));
var HELPERS = new Set("must shall should will would may might can cannot could do does did be been being is are was were has have had need needs not never no longer ever always also only then to it allowed permitted required obliged expected forbidden prohibited banned supposed under any all circumstances at time in case".split(" "));
var MODAL = new Set("must shall should will may can cannot do does is are never has have need needs not".split(" "));
var MIRROR = [["delet eras destroy remov wip discard shred", "keep stor hold retain sav"], ["clos shut lock", "open"], ["refus reject declin", "accept admit"], ["exclud omit", "includ"], ["prevent stop block forbid prohibit ban", "allow permit let tolerat"], ["leav vacat", "stay remain"], ["conceal hid withhold", "disclos tell inform report publish show"]].map((x) => x.map((y) => y.split(" ")));
var BETWEEN = new Set("above after before below beyond during inside outside over through until within without".split(" "));
var root = (w) => w.replace(/(?:ing|ed|es|s)$/, "").replace(/e$/, "").replace(/([^aeiou])\1$/, "$1");
function action(d, text) {
  const w = longForm(clean(text)).toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter(Boolean), m = w.findIndex((x) => MODAL.has(x));
  let i = m >= 0 ? m : clean(d.who || "").split(/\s+/).filter(Boolean).length;
  while (i < w.length && (HELPERS.has(w[i]) || /ly$/.test(w[i]) && !/^(?:apply|supply|reply|rely|comply|imply|multiply|fly)$/.test(w[i]))) i++;
  return { said: w[i] || "", verb: root(w[i] || ""), what: w.slice(i + 1).filter((x) => !STOP.has(x) && !BETWEEN.has(x)).map(root).slice(0, 3) };
}
var clause = (t) => plain((t.match(/\b(?:unless|without|except|until|before|after|only|if|when|once|provided|other than|apart from)\b.*$/i) || [""])[0]);
var EXCEPTION = /\b(unless|without|except|other than|apart from|save for)\b(.*)$/i;
var SIDES = "with without|if unless|when unless|above below|above under|over below|over under|more less|more fewer|least more|longer shorter|older younger|before after|before by|until after|until from|inside outside|in outside|within outside|during outside|within beyond|on off".split("|").map((x) => x.split(" "));
var telling = (t) => clean(t).toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter((w) => w && !STOP.has(w) && !HELPERS.has(w)).map(root);
var denials = (t) => (t.replace(/\b(?:under|in) no (?:circumstances?|case|event|way)\b/gi, "").match(/\b(?:not|cannot|never|no|none|nobody)\b/gi) || []).length;
function elsewhere(ban, ask, verb) {
  const e = ban.match(EXCEPTION), f = ask.match(EXCEPTION), like = e && f && e[1].toLowerCase() === f[1].toLowerCase() && telling(e[2])[0] === telling(f[2])[0];
  const named = (m, other) => m && !like && telling(m[2]).some((w) => telling(other).includes(w));
  if (named(e, ask) || named(f, ban)) return true;
  const a = e && !like ? ban.slice(0, e.index) : ban, b = f && !like ? ask.slice(0, f.index) : ask, x = telling(a), y = telling(b), has = (t, w) => new RegExp(`\\b${w}\\b`, "i").test(t);
  const limits = (t) => new RegExp(`\\b(?:for|${verb}\\p{L}*) (?:more|less|fewer|longer|shorter|over|under|at least|at most|up to)\\b`, "iu").test(t);
  return x.some((w) => !y.includes(w)) && y.some((w) => !x.includes(w)) || Math.max(0, denials(a) - 1) !== denials(b) || limits(a) !== limits(b) || wordDiff(a, b).some((p, k, parts2) => p.type === "gone" && parts2[k + 1]?.type === "new" && SIDES.some(([v, w]) => has(p.text, v) && has(parts2[k + 1].text, w) || has(p.text, w) && has(parts2[k + 1].text, v)));
}
var forbids = (ask, ban) => (longForm(ask).match(/\b(?:not|never|no|avoid|without)\b(?: (?:an?|the|any|his|her|its|our|your|their|prior|written))* [\p{L}\p{N}]+/giu) || []).some((x) => !plain(ban).includes(plain(x)));
function turn(old, text, now) {
  const was = full(old), ban = old.kind === "not" ? was : text, ask = old.kind === "not" ? text : was;
  if (old.kind === "not" === (now.kind === "not") || forbids(ask, ban)) return "";
  const a = action(old, was), b = action(now, text), same = a.verb === b.verb && (!a.what.length || !b.what.length || b.what.includes(a.what[0]) || a.what.includes(b.what[0]));
  return !same ? "unsure" : clause(ban) && clause(ask) && clause(ban) !== clause(ask) && !/^(?:without|unless|except)/.test(clause(ask)) || elsewhere(longForm(ban), longForm(ask), a.verb) ? "other" : "sure";
}
var STATES = [[/\b(?:closed|shut|locked)\b/i, /\b(?:open|unlocked)\b/i], [/\b(?:clean|tidy|clear)\b/i, /\b(?:dirty|untidy|blocked)\b/i], [/\b(?:confidential|secret|private)\b/i, /\bpublic\b/i], [/\bswitched on\b/i, /\bswitched off\b/i]];
var either = (list2, a, b, has) => list2.some(([x, y]) => has(x, a) && has(y, b) || has(y, a) && has(x, b));
var mirrored = (old, now) => {
  if (old.kind === "not" === (now.kind === "not") || sideKey(old.who) !== sideKey(now.who)) return false;
  const a = action(old, full(old)), b = action(now, full(now));
  return a.what.some((x) => b.what.includes(x)) && (either(MIRROR, a.verb, b.verb, (list2, w) => list2.includes(w)) || either(STATES, full(old), full(now), (r, t) => r.test(t)));
};
var people = (who) => new Set((who || "").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w && !NEUTRAL.has(w)).map(root));
var NEUTRAL = new Set("the a an any each every all no only either both other two three one this that these those their his her its our your and or of for in who that which".split(" "));
var alike = (old, now) => {
  if (old.kind === "not" ? now.kind !== "not" : now.kind === "not") return false;
  const a = action(old, full(old)), b = action(now, full(now)), p = people(old.who), q = people(now.who), same = sideKey(old.who) === sideKey(now.who);
  if (!a.verb || !(same || [...p].some((w) => q.has(w)))) return false;
  if (a.verb === b.verb) return a.what.length + b.what.length === 0 || a.what.some((x) => b.what.includes(x));
  return same && a.what.some((x) => b.what.includes(x)) && (weaker(a.verb, b.verb) || TRY.test(full(now)) && !TRY.test(full(old)));
};
var STILL = /\b(?:website|web ?page|online|in public|(?:to|for) the public|aloud|out loud|notice ?board|on (?:the|a|its|our) wall|newsletter|e-?mails?|letters?|log ?books?|in the log|in writing|available|shows?|hangs?|sends?|presents?|explains?|circulates?|distributes?|hands? out|writes? (?:\w+ ){0,3}?(?:to|down)|puts? up|reads? (?:\S+ ){0,3}?(?:out|aloud))\b/i;
var stillTold = (was, text) => STILL.test(text) && !(seenBy(text)?.value === 1 && seenBy(was)?.value !== 1);
var retold = (old, now) => old.kind === "report" && now.kind !== "not" && sideKey(old.who) === sideKey(now.who) && (now.kind === "report" || stillTold(full(old), full(now))) && telling(full(now)).includes(action(old, full(old)).what[0]);
var KIN = ["wash clean rins scrub wip", "repair fix mend", "check inspect examin review verify control", "answer reply respond", "begin start commenc launch", "end finish stop ceas clos conclud", "buy purchas acquir", "giv provid supply offer deliver hand", "keep retain stor sav hold", "delet eras remov destroy", "choos select pick elect appoint", "ask request", "mak creat produc prepar draft writ", "build construct", "help assist support", "get obtain receiv", "collect gather", "complet fill finish", "leav vacat", "pay settl", "throw discard dispos", "maintain keep", "explain describ justify", "watch observ monitor supervis", "follow obey respect observ comply", "decid determin", "discuss debat", "bring carry tak transport", "protect guard secur", "train teach educat", "change alter amend modify"].map((x) => x.split(" "));
var reworded = (old, now) => {
  if (old.kind === "not" !== (now.kind === "not") || sideKey(old.who) !== sideKey(now.who)) return false;
  const a = action(old, full(old)), b = action(now, full(now));
  return a.what.length > 0 && a.what.length === b.what.length && a.what.every((x) => b.what.includes(x)) && KIN.some((k) => k.includes(a.verb) && k.includes(b.verb));
};
var RETOLD = "The new sentence uses other words for telling others. Check who can still notice it.";
var longerIn = (old, was, text) => {
  const [a, b] = old.kind === "not" ? [measures("most", was)[0], measures("limit", text)[0]] : [measures("limit", was)[0], measures("most", text)[0]];
  return a && change(a, b) > 0 ? [`The time is longer: ${became(a, b)}`] : [];
};
var SWITCHED = (old) => `The wording changed from ${old.kind === "not" ? "a prohibition to a requirement" : "a requirement to a prohibition"}. Check if the action is still the same.`;
var ELSEWHERE = "The new version is about other people or cases. Check if someone could follow both versions.";
var TRY = /\b(?:try|tries|aims?|hopes?|intends?|plans?|seeks?|strives?|attempts?|endeavou?rs?|encouraged|invited|advised) (?:not )?to\b|\bdo(?:es)? (?:our|their|its|your) best\b|\bconsiders?\b/i;
var ALL = /\b(?:all|every|each)\b/i;
var SOME = /\b(?:some|(?<!\b(?:at|the|very) )most|(?<!\b(?:as|how|so|too) )many|selected|certain|major|important)\b/i;
var behind = (t, m) => root((t.slice(m.index + m[0].length).toLowerCase().match(/^(?: (?:of|the|its|our|their|these|those))* ([\p{L}-]+)/u) || ["", ""])[1]);
var stillAll = (was, text) => {
  const each = (t) => [...t.matchAll(new RegExp(ALL.source, "gi"))].map((m) => behind(t, m)), now = each(text);
  return each(was).every((w) => now.includes(w));
};
var PART = /\b(?:(?:an?|the) )?(?:\w+ )?(?:summary|summaries|parts?|extracts?|excerpts?|outline|overview|selection|sample|half|thirds?|quarters?) of\b/i;
var partOf = (t) => {
  const m = t.match(PART);
  return m && !/\b(?:as|and|or|plus|with|including|also|take|takes)\s*$/i.test(t.slice(0, m.index)) && !/^(?:as|and|or|plus|with|including|also|takes?)\b/i.test(m[0]) ? m[0].toLowerCase() : "";
};
var NO_KIND = /^(?:the|an?|its|our|their|his|her|your|my|this|these|those|such|and|or|of|to|in|on|for|by|at|with|within|without|before|after|from|if|when|once|twice|both|other|more|both|\d+)$/;
function narrower(was, text) {
  const parts2 = wordDiff(was, text), out = [], list2 = (t) => t.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
  parts2.forEach((p, k) => {
    const next = parts2[k + 1];
    if (p.type !== "gone" || next?.type !== "new" || !/^(?:all|every|each|any)\b/i.test(p.text) || ALL.test(next.text)) return;
    const noun = list2(p.text).filter((w) => !/^(?:all|every|each|any|of|the|its|our|their)$/.test(w)).pop(), now = list2(next.text);
    if (noun ? root(now.pop() || "") !== root(noun) : parts2[k + 2]?.type !== "same") return;
    const kind = now.filter((w) => !/^(?:the|its|our|their)$/.test(w));
    if (noun && kind.length === 2 && kind[1] === "of") kind.pop();
    if (kind.length && kind.length < 4 && !kind.some((w) => NO_KIND.test(w) || COUNT[w])) out.push(became({ words: p.text }, { words: next.text }));
  });
  return out;
}
var LESS = [["consult involve", "inform tell notify"], ["ensur guarante secur", "promot encourag support help facilitat"], ["prevent stop end eliminat avoid", "reduc limit minimis minimiz mitigat discourag"], ["repair fix replac", "check inspect report"], ["obtain get", "seek request"], ["refund reimburs pay", "lend credit"], ["publish", "record not fil"]].map((x) => x.map((y) => y.split(" ")));
var weaker = (a, b) => LESS.some(([x, y]) => x.includes(a) && y.includes(b));
function weakerVerb(old, was, now, text) {
  if (old.kind === "not" || now.kind === "not") return [];
  const a = action(old, was), b = action(now, text);
  return a.what.some((x) => b.what.includes(x)) && weaker(a.verb, b.verb) ? [`The new verb asks for less: ${became({ words: a.said }, { words: b.said })}`] : [];
}
var HEADS = new RegExp(`^(${Object.keys(COUNT).join("|")}|\\d+) (?!(?:minute|hour|day|week|month|year)s?\\b|(?:or|and|to|of)\\b)[\\p{L}]+`, "iu");
function fewerPeople(old, now) {
  const a = (old.who || "").match(HEADS), b = (now.who || "").match(HEADS);
  return a && b && old.kind !== "not" && num(b[1]) < num(a[1]) ? [`Fewer people must do it: ${became({ words: a[0] }, { words: b[0] })}`] : [];
}
var FIRM = ["must", "must-not", "required", "responsible", "agrees", "will"];
var first = (re2, t) => (longForm(t).match(re2) || [""])[0].toLowerCase();
function softer(old, text, stillDuty, now = {}) {
  const why = [], was = full(old), time = stillDuty ? now.time : first(TIME, text);
  const undone = !stillDuty && old.kind === "not" && !/\b(?:may|might|can|could|not|never|no|allowed|permitted)\b/i.test(longForm(text)) && turn(old, text, { kind: "do", who: old.who }) === "sure";
  if (!stillDuty) why.push(undone ? OPPOSITE : "The new sentence is no longer a duty.");
  if (undone) return why;
  if (!stillDuty && old.kind === "not" && /\b(?:(?:is|are) (?:now |also )?(?:allowed|permitted)|may)\b/i.test(text) && !/\b(?:not|never|no)\b/i.test(longForm(text)) && action(old, was).verb === action({ who: old.who }, text).verb) return ["The old version forbids it, the new one allows it."];
  if (stillDuty && now.rule === "should" && old.rule !== "should") why.push(FIRM.includes(old.rule) && old.word ? `“${old.word}” became “should”.` : "The new sentence only says “should”.");
  const turned = stillDuty ? turn(old, text, now) : "";
  if (turned === "other") return [];
  if (turned === "unsure") return mirrored(old, now) ? longerIn(old, longForm(was), longForm(text)) : [];
  if (turned === "sure") why.push(OPPOSITE);
  const effort = first(TRY, text);
  if (effort && !first(TRY, was)) why.push(`“${effort}” is new.`);
  if (first(SOME, text) && !first(SOME, was) && first(ALL, was) && !stillAll(was, text)) why.push(`“${first(ALL, was)}” became “${first(SOME, text)}”.`);
  else if (old.kind !== "not" && !/^(?:every|each)\b/i.test(old.time) && !audience(was, text).length) why.push(...narrower(was, text));
  const part = old.kind !== "not" && partOf(text);
  if (part && !partOf(was)) why.push(`“${part}” is new.`);
  const few = stillDuty ? fewerPeople(old, now) : [];
  if (stillDuty) why.push(...few, ...weakerVerb(old, was, now, text));
  const ban = old.kind === "not" && !UNDONE.test(longForm(was)) && stillDuty && now.kind === "not";
  if (old.time && !time && !ban && !rescheduled(was, text) && !swapped(longForm(was), longForm(text))) why.push(`The time is gone: “${old.time}”.`);
  const vague = (now.vague || []).filter((w) => !(old.vague || []).includes(w));
  if (vague.length) why.push(`${/^\S+$/.test(vague.join(" ")) ? "The new word is" : "The new words are"} vague: “${vague.join("”, “")}”.`);
  why.push(...numbers(longForm(was), longForm(text), old.kind === "not"), ...dates(longForm(was), longForm(text), old.kind === "not"), ...audience(was, text));
  if (stillDuty && !few.length) for (const x of smaller(old, longForm(was), longForm(text))) {
    const said = x.match(/“(.+?)”/)[1];
    if (!why.some((w) => w.includes(said))) why.push(x);
  }
  if (stillDuty) for (const x of wording(longForm(was), longForm(text), old.kind === "not" && now.kind === "not")) {
    const said = x.match(/“(.+)”/)[1];
    if (![old.time, ...vague, effort].some((w) => w && said.toLowerCase().includes(w.toLowerCase()))) why.push(x);
  }
  return why;
}
var ASKS_FIRST = /\b(?:ask|permission|consent|approv\w+|agree\w*)\b/i;
var read = (t) => {
  const x = ready(t);
  return { plain: bareSigns(x), marks: markKey(x) };
};
function parts(docs, duties) {
  const own = new Set(duties.map((d) => plain(d.quote)));
  return docs.flatMap((d) => {
    const out = [], rows = /* @__PURE__ */ new Map();
    for (const b of blocks(d.text, { all: true })) {
      if (/^\W*observed by\W*:/i.test(b.text)) continue;
      const at = { line: b.line, file: d.name };
      if (b.type === "heading") {
        const t = b.text.replace(/^[\d.()\s]+/, "").trim();
        out.push({ text: t, ...read(t), ...at });
        continue;
      }
      if (b.type !== "cell") {
        for (const t of sentences(b.text)) out.push({ text: t, ...read(t), ...at });
        continue;
      }
      if (!rows.has(b.line)) {
        const row2 = { text: "", cells: [], marks: "", ...at };
        rows.set(b.line, row2);
        out.push(row2);
      }
      const row = rows.get(b.line), cell2 = read(b.text);
      row.text += (row.text && " · ") + b.text;
      if (!own.has(cell2.plain)) {
        row.cells.push(cell2.plain);
        row.marks += `${cell2.marks}|`;
      }
    }
    return out;
  });
}
function partsOnlyIn(was, now, from) {
  const there = new Set(now.map((x) => x.plain || x.cells?.join("\n"))), rows = now.filter((x) => x.cells), known = from.map((d) => plain(d.quote));
  const inRow = (cells) => rows.some((r) => {
    let i = 0;
    for (const c of r.cells) if (c === cells[i]) i++;
    return i === cells.length;
  });
  const ofDuty = (x) => known.some((k) => k === x || x.split(" ").length > 3 && (k.includes(x) || x.includes(k)));
  return was.filter((x) => x.cells ? x.cells.some(Boolean) && !there.has(x.cells.join("\n")) && !inRow(x.cells) : x.plain && !there.has(x.plain) && !ofDuty(x.plain)).map(({ text, line, file }) => ({ text, line, file }));
}
function otherMarks(was, now, from) {
  const key = (x) => x.cells ? `row ${x.cells.join("\n")}` : x.plain, there = /* @__PURE__ */ new Map(), known = new Set(from.map((d) => plain(d.quote)));
  for (const x of now) if (key(x)) there.set(key(x), [...there.get(key(x)) || [], x]);
  return was.filter((x) => key(x) && !known.has(x.plain)).flatMap((x) => {
    const same = there.get(key(x));
    if (!same || same.some((y2) => y2.marks === x.marks)) return [];
    const y = same[0], show = (z) => ({ quote: z.text, line: z.line, file: z.file });
    return [{ before: show(x), after: show(y), note: x.cells ? "Only the punctuation changed." : pointNote(x.text, y.text) }];
  });
}
function otherParts(was, now, from, to) {
  const others = partsOnlyIn(was, now, from), fresh = partsOnlyIn(now, was, to), pairs = [], used = /* @__PURE__ */ new Set();
  others.forEach((a, i) => fresh.forEach((b, j) => {
    const s = likeness(a.text, b.text, CHANGED);
    if (s >= CHANGED) pairs.push([s, i, j]);
  }));
  for (const [, i, j] of pairs.sort((p, q) => q[0] - p[0] || Math.abs(p[1] - p[2]) - Math.abs(q[1] - q[2]) || p[1] - q[1])) if (!others[i].now && !used.has(j)) {
    others[i].now = fresh[j];
    used.add(j);
  }
  return { others, newParts: fresh.filter((_, j) => !used.has(j)) };
}
var LINKS = /(?<!!)\[([^\[\]\n]{1,300})\]\(\s{0,3}<?([^)\s>[]{1,2000})>?(?:\s[^)\n]{0,300})?\)|<a\s[^<>]{0,500}?href\s{0,3}=\s{0,3}["']([^"'\s<>]{1,2000})["'][^<>]{0,500}>([^<]{1,500})<\/a>/gi;
var WEB = /^(?:[a-z][a-z\d+.-]*:|\/\/|www\.)/i;
function linksIn(docs, duties, rest) {
  const own = /* @__PURE__ */ new Map(), loose = [], last = (list2) => list2.sort((p, q) => q.line - p.line)[0];
  for (const doc of docs) {
    const here = duties.filter((d) => d.file === doc.name), other = rest.filter((x) => x.file === doc.name);
    doc.text.split(/\r\n?|\n/).forEach((t, k) => {
      for (const m of t.matchAll(LINKS)) {
        const label = clean(m[1] || m[4]), to = m[2] || m[3], line = k + 1;
        if (!label || to.startsWith("#")) continue;
        const x = { label, to, key: places(to)[0]?.key || to, line, file: doc.name };
        const duty = last(here.filter((d) => d.line <= line && full(d).includes(label))), part = last(other.filter((o) => o.line <= line && o.text.includes(label)));
        if (duty && (!part || duty.line >= part.line)) own.set(duty, [...own.get(duty) || [], x]);
        else loose.push({ ...x, plain: part?.plain });
      }
    });
  }
  return { own, loose };
}
function linkNote(was = [], now = []) {
  const rest = [...now], gone = was.filter((x2) => {
    const k = rest.findIndex((y) => y.key === x2.key);
    if (k >= 0) rest.splice(k, 1);
    return k < 0;
  });
  for (const x2 of gone) {
    const y = rest.find((z) => z.label.toLowerCase() === x2.label.toLowerCase());
    if (y) return `Check the link behind “${x2.label}”: “${x2.to}” became “${y.to}”.`;
  }
  const x = gone.find((z) => WEB.test(z.to));
  return x ? `The link behind “${x.label}” is gone: “${x.to}”.` : "";
}
function otherLinks(was, now, there) {
  const rest = [...now.loose, ...[...now.own.values()].flat()], take = (x, test) => {
    const k = rest.findIndex((y) => y.label.toLowerCase() === x.label.toLowerCase() && test(y));
    return k < 0 ? null : rest.splice(k, 1)[0];
  };
  const part = (x) => ({ text: `The link behind “${x.label}”: ${x.to}`, line: x.line, file: x.file });
  return was.loose.filter((x) => !take(x, (y) => y.key === x.key)).flatMap((x) => {
    const y = take(x, () => true);
    return y ? [{ ...part(x), now: part(y) }] : WEB.test(x.to) && there.has(x.plain) ? [part(x)] : [];
  });
}
var sectionKey = (t) => (t || "").replace(/^[\d.()\s]+/, "").trim().toLowerCase();
var sectionName = (t) => (t || "").replace(/^[\d.()\s]+/, "").trim();
function movedNote(a, b, still) {
  const was = sectionKey(a.section), now = sectionKey(b.section);
  return was && now && was !== now && still.has(was) && /^(?:you)?$/i.test(a.who || "") ? `It moved from “${sectionName(a.section)}” to “${sectionName(b.section)}”. Check who must do it now.` : "";
}
function compareVersions(before, after) {
  const oldDocs = asDocs(before), newDocs = asDocs(after);
  const from = oldDocs.flatMap((d) => findDuties(d.text, { file: d.name }));
  const to = newDocs.flatMap((d) => findDuties(d.text, { file: d.name }));
  const usedOld = /* @__PURE__ */ new Set(), usedNew = /* @__PURE__ */ new Set(), same = [], changed = [];
  const oldForms = from.map(forms), newForms = to.map(forms);
  for (const key of [(f) => `${f.plain}
${f.marks}
${f.section}`, (f) => `${f.plain}
${f.marks}`, (f) => f.plain]) {
    const waiting = /* @__PURE__ */ new Map();
    newForms.forEach((f, j) => {
      if (!usedNew.has(j)) waiting.set(key(f), [...waiting.get(key(f)) || [], j]);
    });
    oldForms.forEach((f, i) => {
      const j = usedOld.has(i) ? void 0 : waiting.get(key(f))?.shift();
      if (j === void 0) return;
      usedOld.add(i);
      usedNew.add(j);
      same.push({ before: from[i], after: to[j], likeness: 1, exact: f.marks === newForms[j].marks });
    });
  }
  same.sort((p, q) => from.indexOf(p.before) - from.indexOf(q.before));
  const pairs = [];
  oldForms.forEach((a, i) => {
    if (!usedOld.has(i)) newForms.forEach((b, j) => {
      if (usedNew.has(j)) return;
      const s = pairScore(a, b);
      if (s >= CHANGED) pairs.push([s, i, j]);
    });
  });
  pairs.sort((p, q) => q[0] - p[0] || p[1] - q[1] || p[2] - q[2]);
  for (const [s, i, j] of pairs) {
    if (usedOld.has(i) || usedNew.has(j)) continue;
    usedOld.add(i);
    usedNew.add(j);
    changed.push({ before: from[i], after: to[j], likeness: Math.round(s * 100) / 100 });
  }
  from.forEach((d, i) => {
    const j = usedOld.has(i) ? -1 : to.findIndex((n, k) => !usedNew.has(k) && (mirrored(d, n) || alike(d, n) || retold(d, n) || reworded(d, n)));
    if (j < 0) return;
    usedOld.add(i);
    usedNew.add(j);
    changed.push({ before: d, after: to[j], likeness: Math.round(pairScore(oldForms[i], newForms[j]) * 100) / 100 });
  });
  const texts = newDocs.flatMap((d) => blocks(d.text).filter((b) => b.type !== "heading").flatMap((b) => sentences(b.text).map((t) => ({ text: t, line: b.line, file: d.name }))));
  const taken = new Set([...usedNew].map((j) => to[j].quote)), weaker2 = [];
  const lost = from.filter((_, i) => !usedOld.has(i)).filter((d) => {
    let best = null;
    for (const t of texts) {
      if (taken.has(t.text)) continue;
      const least = d.kind === "not" && /\b(?:unless|without|except)\b/i.test(d.quote) && ASKS_FIRST.test(t.text) ? 0.6 : 0.8, s = Math.max(likeness(d.quote, t.text), Math.max(covered(d.quote, t.text), covered(t.text, d.quote)) >= least ? CHANGED : 0);
      if (s >= CHANGED && (!best || s > best.s)) best = { s, t };
    }
    if (!best) return true;
    const j = to.findIndex((n, k) => !usedNew.has(k) && n.quote === best.t.text.replace(/[;,]\s*(?:and|or)?\s*$/i, ""));
    if (j >= 0) usedNew.add(j);
    taken.add(best.t.text);
    weaker2.push({ before: d, after: { ...j >= 0 ? to[j] : { quote: best.t.text, line: best.t.line, file: best.t.file } }, why: softer(d, best.t.text, j >= 0, j >= 0 ? to[j] : {}) });
    return false;
  });
  const gone = lost.map((d) => {
    let best = null;
    for (const n of to) {
      const s = covered(bare(d), full(n));
      if (s >= SIMILAR && (!best || s > best.likeness)) best = { quote: n.quote, file: n.file, line: n.line, likeness: Math.round(s * 100) / 100 };
    }
    return { ...d, similar: best };
  });
  const added = to.filter((_, j) => !usedNew.has(j));
  for (const p of changed) p.why = softer(p.before, full(p.after), true, p.after);
  for (const p of weaker2) if (!p.why.length) changed.push(p);
  for (const p of /* @__PURE__ */ new Set([...changed, ...weaker2])) {
    const now = p.after.kind ? full(p.after) : p.after.quote;
    const turned2 = p.after.kind ? turn(p.before, now, p.after) : "";
    if (turned2 === "unsure") p.note = SWITCHED(p.before);
    else if (turned2 === "other") p.note = ELSEWHERE;
    else if (p.before.kind === "not" && p.after.kind === "not" && !p.why?.length && timing(longForm(full(p.before)), longForm(now))) p.note = timing(longForm(full(p.before)), longForm(now));
    else if (rescheduled(full(p.before), now)) p.note = "The schedule changed. Check if it now happens more or less often.";
    else if (unclearDate(longForm(full(p.before)), longForm(now))) p.note = unclearDate(longForm(full(p.before)), longForm(now));
    else if (unclearTime(longForm(full(p.before)), longForm(now))) p.note = unclearTime(longForm(full(p.before)), longForm(now));
    else if (swapped(longForm(full(p.before)), longForm(now))) p.note = swapped(longForm(full(p.before)), longForm(now));
    else if (!p.why?.length && p.after.kind && p.after.kind !== "report" && retold(p.before, p.after)) p.note = RETOLD;
  }
  const oldParts = parts(oldDocs, from), newParts = parts(newDocs, to), oldLinks = linksIn(oldDocs, from, oldParts), newLinks = linksIn(newDocs, to, newParts), linked = [oldLinks, newLinks].every((x) => x.own.size + x.loose.length);
  const links = (p) => linked ? linkNote(oldLinks.own.get(p.before), newLinks.own.get(p.after)) : "", still = new Set(newDocs.flatMap((d) => blocks(d.text).filter((b) => b.type === "heading").map((b) => sectionKey(b.text))));
  const kept = [], marks = [];
  for (const { exact: exact2, ...p } of same) {
    const was = full(p.before), now = full(p.after), note = [exact2 ? "" : bracketNote(was, now), movedNote(p.before, p.after, still)].filter(Boolean).join(" ");
    if (note || links(p)) changed.push({ ...p, why: [], ...note ? { note } : {} });
    else if (exact2) kept.push(p);
    else marks.push({ ...p, note: pointNote(was, now) });
  }
  const turned = [...changed, ...weaker2].filter(turnedOf), silent = [...changed, ...weaker2.filter((p) => p.why.length)].filter((p) => !turned.includes(p) && !p.note && p.before.kind === "report" && p.after.kind && p.after.kind !== "report");
  const loud = (p) => !silent.includes(p) && !turned.includes(p);
  const soft = [...changed.filter((p) => p.why?.length), ...weaker2.filter((p) => p.why.length)].filter(loud);
  const other = changed.filter((p) => !p.why?.length).filter(loud);
  for (const p of [...turned, ...soft, ...other]) {
    const was = longForm(full(p.before)), now = longForm(p.after.kind ? full(p.after) : p.after.quote), notes = [p.note, signNote(was, now), placeNote(was, now), links(p), numberNote(undated(was), undated(now))].filter(Boolean);
    if (notes.length) p.note = notes.join(" ");
  }
  for (const p of other) if (!p.note && p.after.kind) {
    const x = firmer(longForm(full(p.before)), longForm(full(p.after)), p.before.kind === "not");
    if (x) p.fact = x;
  }
  for (const x of [turned, soft, other]) x.sort((a, b) => Boolean(b.note) - Boolean(a.note) || from.indexOf(a.before) - from.indexOf(b.before));
  const newText = newDocs.map((d) => blocks(d.text).map((b) => b.text).join("\n")).join("\n");
  const oldLines = oldDocs.flatMap((d) => observerLines(d.text).map((l) => ({ ...l, file: d.name })));
  const newLines = newDocs.flatMap((d) => observerLines(d.text).map((l) => ({ ...l, file: d.name })));
  const linesGone = oldLines.filter((l) => !newLines.some((n) => likeness(l.text, n.text) >= CHANGED));
  const observersGone = [...gone.filter((d) => d.kind === "report" || /observed by|become known|visible|inspect/i.test(d.quote)), ...silent.map((p) => ({ ...p.before, now: { quote: p.after.quote, file: p.after.file, line: p.after.line } }))].sort((a, b) => from.findIndex((d) => d.id === a.id) - from.findIndex((d) => d.id === b.id));
  const rest = otherParts(oldParts, newParts, from, to), pointedParts = otherMarks(oldParts, newParts, from);
  if (linked) rest.others.push(...otherLinks(oldLinks, newLinks, new Set(newParts.map((x) => x.plain))));
  const roles = /* @__PURE__ */ new Map();
  for (const d of from) {
    const k = sideKey(d.who);
    if (k) roles.set(k, { key: k, label: d.who, duties: (roles.get(k)?.duties || 0) + 1 });
  }
  const flat = newText.toLowerCase();
  const isRole = (r) => /^(?:The|A|An|Any|Each|Every) (?:[\p{Lu}][\p{L}’'-]*)(?: [\p{Lu}&][\p{L}’'-]*)*$/u.test(r.label) && !/(?:policy|constitution|rule|form|system|process|period|resolution|amendment|proposal|record|agreement|document|section|sanction)s?$/i.test(r.key) || /(?:member|candidate|chair|secretary|treasurer|guest|host|panel|committee|board|respondent|volunteer|officer|steward|facilitator|mediator)$/.test(r.key);
  const rolesGone = [...roles.values()].filter((r) => r.key.split(" ").length <= 3 && isRole(r) && !new RegExp(`\\b${r.key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "i").test(flat));
  const heads = (docs) => docs.flatMap((d) => blocks(d.text).filter((b) => b.type === "heading").map((b) => b.text.replace(/^[\d.()\s]+/, "").trim()));
  const newHeads = new Set(heads(newDocs).map((h) => h.toLowerCase()));
  const sentencesNew = newDocs.flatMap((d) => blocks(d.text).filter((b) => b.type !== "heading").map((b) => b.text));
  const stillMentioned = [];
  for (const h of new Set(heads(oldDocs))) {
    const k = h.toLowerCase();
    if (newHeads.has(k) || k.split(/\s+/).length < 2 || k.split(/\s+/).length > 5) continue;
    const where = sentencesNew.find((t) => t.toLowerCase().includes(k));
    if (where) {
      const i = where.toLowerCase().indexOf(k);
      const a = where.lastIndexOf(". ", i) + 1, b = where.indexOf(". ", i);
      stillMentioned.push({ heading: h, sentence: where.slice(a, b < 0 ? void 0 : b + 1).trim() });
    }
  }
  return { counts: { before: from.length, after: to.length, kept: kept.length, marks: marks.length, turned: turned.length, softer: soft.length + silent.length, changed: other.length, gone: gone.length, added: added.length }, gone, observersGone, linesGone, turned, softer: soft, changed: other, added, kept, marks: [...marks, ...pointedParts].sort((a, b) => a.before.file === b.before.file ? a.before.line - b.before.line : 0), rolesGone, stillMentioned, ...rest };
}
var cut = (t, n) => t.length > n ? t.slice(0, n - 1) + "…" : t;
var say = (d) => (d.lead ? d.lead.replace(/:$/, "") + " … " : "") + d.quote + (d.topics?.length ? ": " + d.topics.join("; ") : "");
var countsText = (c) => `${c.before} ${c.before === 1 ? "duty" : "duties"} before, ${c.after} after. ${c.kept} stayed the same,${c.marks ? ` ${c.marks} ${c.marks === 1 ? "has" : "have"} other punctuation,` : ""} ${c.changed} changed,${c.turned ? ` ${c.turned} now ${c.turned === 1 ? "says" : "say"} the opposite,` : ""} ${c.softer} became softer, ${c.gone} disappeared, ${c.added} ${c.added === 1 ? "is" : "are"} new.`;
var SAME = "“The same” means the same words, numbers, signs, addresses and punctuation. Only capitals, the form of a quotation mark or a dash and the form of a date, a time or a sum can differ.";
var NOTICED = "Others may no longer notice";
var JUDGE = "The words changed. The page cannot tell if the new ones ask for less.";
function lossOf(c) {
  const n = c.counts.softer + c.counts.gone, o = c.observersGone.length, l = c.linesGone.length;
  const more2 = [o && (o < n ? `${o} of them let others notice.` : n === 1 ? "It let others notice." : "All of them let others notice."), l && (l === 1 ? "One line “Observed by” is gone." : `${l} lines “Observed by” are gone.`)].filter(Boolean).join(" ");
  const r = c.counts.changed, t = c.counts.turned, first2 = !n && !t, review = r ? `${first2 ? "" : "other "}${r === 1 ? "change needs" : "changes need"} your judgement` : "", text = `${n === 1 ? "duty is" : "duties are"} weaker or gone`;
  const heads = [t && { n: t, text: `${t === 1 ? "duty now says" : "duties now say"} the opposite`, more: "" }, n && { n, text, more: more2 }, r && { n: r, text: review, more: r === 1 ? `Please read it${first2 ? "" : ", too"}. It can be a weaker duty.` : `Please read them${first2 ? "" : ", too"}. They can include weaker duties.` }].filter(Boolean);
  const o2 = c.others.length + c.newParts.length, one = o2 === 1, m = c.marks.length, points = m ? { n: m, text: `${m === 1 ? "sentence has" : "sentences have"} the same words, but other punctuation`, more: `Please read ${m === 1 ? "it" : "them"}. A comma or a bracket can change which words belong together.` } : null;
  if (!heads.length && !c.counts.before) heads.push({ n: "", text: c.counts.after ? "No duties in English found in the first text" : "No duties in English found", more: c.counts.after || o2 || m ? "Please read all changes yourself." : "Both texts have the same sentences." });
  else if (!heads.length && o2) heads.push({ n: o2, text: one ? "other part of the text is new, changed or gone" : "other parts of the text are new, changed or gone", more: one ? "The page does not read it as a duty. Please read it, because it can be an exception." : "The page does not read them as duties. Please read them, because one can be an exception." });
  if (points && heads.every((x) => x.n === o2 && o2 && !n && !t && !r)) heads.push(points);
  return { n, text, more: more2, r, review, t, parts: o2, marks: m, points, heads: heads.length ? heads : [{ n: 0, text, more: more2 }] };
}
var WARNING = "The tool compares words and can miss a weaker duty. A person has to read the changes.";
function compareText(c, made = "") {
  const h = lossOf(c), other = c.observersGone.length ? "Other duties" : "Duties";
  const L = [...h.heads.map((x) => `${x.n === "" ? "" : `${x.n} `}${x.text}.${x.more ? " " + x.more : ""}`), ...h.points && !h.heads.includes(h.points) ? [`${h.points.n} ${h.points.text}. ${h.points.more}`] : [], ...c.counts.before + c.counts.after ? [countsText(c.counts), SAME] : [], `${made ? made + " " : ""}${WARNING}`, ""];
  const list2 = (t, a, f) => {
    if (a.length) {
      L.push(t);
      for (const x of a) L.push(...[].concat(f(x)).map((s) => "  " + s));
      L.push("");
    }
  };
  const place = (d) => `${d.file ? d.file + ", " : ""}line ${d.line}`;
  const pair = (p) => [`${place(p.before)}  before: ${say(p.before)}`, `${place(p.after)}  after:  ${say(p.after)}`];
  list2("Duties that now say the opposite", c.turned, (p) => [...pair(p), ...p.note ? [`          ${p.note}`] : []]);
  list2(NOTICED, [...c.linesGone.map((l) => ({ l })), ...c.observersGone.map((d) => ({ d }))], ({ l, d }) => l ? `${place(l)}  Observed by: ${l.text}` : [`${place(d)}  ${say(d)}`, ...d.now ? [`          Now, ${place(d.now)}: ${d.now.quote}`] : [], ...d.similar ? [`          Perhaps covered by ${place(d.similar)}: ${d.similar.quote}`] : []]);
  list2(`${other} that became softer`, c.softer, (p) => [...pair(p), `          ${[...p.why, ...p.note ? [p.note] : []].join(" ")}`]);
  list2("Roles that are no longer mentioned", c.rolesGone, (r) => `${r.label} (${r.duties} ${r.duties === 1 ? "duty" : "duties"} before)`);
  list2("Sections that are gone, although the new text still mentions them", c.stillMentioned, (m) => `${m.heading}: “${m.sentence}”`);
  list2(`${other} that disappeared`, c.gone.filter((d) => !c.observersGone.some((x) => x.id === d.id)), (d) => `${place(d)}  ${say(d)}`);
  list2("Changes that need your judgement", c.changed, (p) => [...pair(p), `          ${p.note || p.fact || JUDGE}`]);
  list2(`Sentences with the same words, but other punctuation: ${c.marks.length}`, c.marks, (p) => [...pair(p), `          ${p.note}`]);
  list2("New duties", c.added, (d) => `${place(d)}  ${say(d)}`);
  list2(`Other parts of the text that are new, changed or gone: ${h.parts}. The search does not read them as duties. It can be wrong.`, [...c.others, ...c.newParts.map((x) => ({ now: x }))], (x) => [x.text && `${place(x)}  ${x.now ? "before" : "gone"}: ${cut(x.text, 600)}`, x.now && `${place(x.now)}  ${x.text ? "after:  " : "new: "}${cut(x.now.text, 600)}`].filter(Boolean));
  L.push("A missing duty may now be in another document. Read the text before you draw a conclusion.");
  return L.join("\n") + "\n";
}

// src/io.mjs
async function inflateRaw(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
async function unzipEntry(bytes, name) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let e = bytes.length - 22;
  while (e >= 0 && v.getUint32(e, true) !== 101010256) e--;
  if (e < 0) throw new Error("This is not a .docx file, or the file is damaged.");
  const count = v.getUint16(e + 10, true);
  let p = v.getUint32(e + 16, true);
  const dec = new TextDecoder();
  for (let i = 0; i < count; i++) {
    if (v.getUint32(p, true) !== 33639248) break;
    const method = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), nlen = v.getUint16(p + 28, true);
    const xlen = v.getUint16(p + 30, true), clen = v.getUint16(p + 32, true), at = v.getUint32(p + 42, true);
    if (dec.decode(bytes.subarray(p + 46, p + 46 + nlen)) === name) {
      const start = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true);
      const data = bytes.subarray(start, start + size);
      return method === 0 ? data : inflateRaw(data);
    }
    p += 46 + nlen + xlen + clen;
  }
  return null;
}
var ENTITY = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
var unescapeXml = (s) => s.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (m, h, d, n) => h ? String.fromCodePoint(parseInt(h, 16)) : d ? String.fromCodePoint(+d) : ENTITY[n] ?? m);
async function docxToText(bytes) {
  const raw = await unzipEntry(bytes, "word/document.xml");
  if (!raw) throw new Error("This file has no Word text in it.");
  const xml = new TextDecoder().decode(raw).replace(/<w:del\b[\s\S]*?<\/w:del>/g, "").replace(/<mc:Fallback>[\s\S]*?<\/mc:Fallback>/g, "");
  const out = [];
  for (const [p] of xml.matchAll(/<w:p[ >][\s\S]*?<\/w:p>/g)) {
    const text = [...p.matchAll(/<w:t(?: [^>]*)?>([\s\S]*?)<\/w:t>|<w:tab\/>|<w:br(?: [^>]*)?\/>|<w:cr\/>|<w:noBreakHyphen\/>/g)].map((m) => m[1] !== void 0 ? unescapeXml(m[1]) : /noBreakHyphen/.test(m[0]) ? "-" : /tab/.test(m[0]) ? " " : "\n").join("").trim();
    if (!text) continue;
    const heading = p.match(/<w:pStyle w:val="(?:Heading|heading|berschrift|Titre|Kop)\s?(\d)"/);
    const list2 = /<w:numPr>/.test(p);
    out.push(heading ? `${"#".repeat(Math.min(6, +heading[1]))} ${text}
` : list2 ? `- ${text}` : `${text}
`);
  }
  return out.join("\n").replace(/(- [^\n]*)\n(?=[^-\n])/g, "$1\n\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
}
async function readFile(name, bytes) {
  if (/\.docx$/i.test(name)) return docxToText(bytes);
  if (/\.(?:txt|md|markdown|text)$/i.test(name) || !/\.\w+$/.test(name)) return new TextDecoder().decode(bytes).replace(/^\uFEFF/, "");
  if (/\.pdf$/i.test(name)) throw new Error("This tool does not open PDF files. Copy the text in the PDF and paste it here.");
  throw new Error("This type of file is not supported. Use .txt, .md or .docx, or paste the text.");
}

// src/docx.mjs
var TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
  return c >>> 0;
});
var HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
var W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
var style = (id, name, p, r, { based = "Normal", next = "Normal", first: first2 = "" } = {}) => `<w:style w:type="paragraph"${first2} w:styleId="${id}"><w:name w:val="${name}"/>${id === "Normal" ? "" : `<w:basedOn w:val="${based}"/><w:next w:val="${next}"/>`}<w:qFormat/><w:pPr>${p}</w:pPr><w:rPr>${r}</w:rPr></w:style>`;
var STYLES = `${HEAD}<w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:eastAsia="Arial" w:cs="Arial"/><w:color w:val="0A090E"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="en-GB"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="140" w:line="288" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>${[
  style("Normal", "Normal", "", "", { first: ' w:default="1"' }),
  style("Title", "Title", '<w:keepNext/><w:spacing w:before="0" w:after="200" w:line="240" w:lineRule="auto"/>', '<w:b/><w:sz w:val="40"/><w:szCs w:val="40"/>'),
  ...[[1, 30, 320], [2, 26, 300], [3, 23, 240]].map(([n, size, before]) => style(`Heading${n}`, `heading ${n}`, `<w:keepNext/><w:spacing w:before="${before}" w:after="100" w:line="240" w:lineRule="auto"/><w:outlineLvl w:val="${n - 1}"/>`, `<w:b/><w:sz w:val="${size}"/><w:szCs w:val="${size}"/>`)),
  style("Item", "List Item", '<w:tabs><w:tab w:val="left" w:pos="454"/></w:tabs><w:spacing w:after="80"/><w:ind w:left="454" w:hanging="454"/>', ""),
  style("ObservedBy", "Observed by", '<w:spacing w:after="200"/>', '<w:color w:val="0E766D"/>', { next: "Normal" }),
  style("ObservedByItem", "Observed by, in a list", '<w:spacing w:after="200"/><w:ind w:left="454"/>', "", { based: "ObservedBy" }),
  style("Note", "Note", '<w:spacing w:before="240"/>', '<w:sz w:val="18"/><w:szCs w:val="18"/>')
].join("")}</w:styles>`;

// src/exchange.mjs
var FORMAT = "observed-by.review/1";
var DUTY_KEYS = ["id", "quote", "original", "partOf", "topics", "lead", "who", "section", "line", "file", "rule", "word", "strength", "kind", "time", "vague"];
var pick = (o, keys) => Object.fromEntries(keys.filter((k) => o[k] !== void 0 && o[k] !== null && o[k] !== "" && !(Array.isArray(o[k]) && !o[k].length)).map((k) => [k, o[k]]));
function toFile(review) {
  const a = {};
  for (const d of review.duties) {
    const x = pick(current(review.answers[d.id]), Object.keys(blankAnswers()));
    if (x.trust === false) delete x.trust;
    if (Object.keys(x).length) a[d.id] = x;
  }
  const out = { format: FORMAT, questions: QUESTION_SET, title: review.title || "", source: review.source || "", reviewer: review.reviewer || "", date: review.date || "", power: review.power || {}, duties: review.duties.map((d) => pick(d, DUTY_KEYS)), answers: a };
  out.results = Object.fromEntries(review.duties.map((d) => {
    const r = reviewDuty(d, review.answers[d.id]);
    return [d.id, { result: r.result, fix: r.fix, line: r.line }];
  }));
  if (review.text) out.text = review.text;
  return JSON.stringify(out, null, 2) + "\n";
}
var str = (x, max = 2e4) => typeof x === "string" ? x.slice(0, max) : "";
var oneOf = (x, list2) => list2.includes(x) ? x : "";
function fromFile(json) {
  let o;
  try {
    o = JSON.parse(json);
  } catch {
    throw new Error("This is not a saved review. The file has no valid JSON.");
  }
  if (!o || o.format !== FORMAT) throw new Error("This is not a saved Observed By review.");
  if (!Array.isArray(o.duties) || o.duties.length > 5e3) throw new Error("The list of duties is missing or too long.");
  const ids = /* @__PURE__ */ new Set();
  const duties = o.duties.map((d, i) => {
    const id = str(d.id, 40).replace(/[^\w-]/g, "") || `x${i}`;
    if (ids.has(id)) throw new Error(`Two duties have the same id: ${id}`);
    ids.add(id);
    return { id, quote: str(d.quote), ...d.original ? { original: str(d.original), edited: true } : {}, ...d.partOf ? { partOf: str(d.partOf) } : {}, topics: Array.isArray(d.topics) ? d.topics.map((t) => str(t)) : [], lead: d.lead ? str(d.lead) : null, who: str(d.who, 200), section: str(d.section, 300), line: Number.isInteger(d.line) ? d.line : 0, file: str(d.file, 300), rule: str(d.rule, 20) || "person", word: str(d.word, 200), strength: d.strength === "possible" ? "possible" : "likely", kind: oneOf(d.kind, ["do", "not", "report"]) || "do", time: str(d.time, 100), vague: Array.isArray(d.vague) ? d.vague.map((t) => str(t, 60)).slice(0, 20) : [] };
  });
  const answers = {};
  for (const d of duties) {
    const x = (o.answers || {})[d.id] || {};
    answers[d.id] = { notice: oneOf(x.notice, NOTICE.map(([k]) => k)), observer: str(x.observer, 500), sign: str(x.sign, 1e3), soon: oneOf(x.soon, SOON.map(([k]) => k)), tell: str(x.tell, 500), tellSaid: oneOf(x.tellSaid, ["no", "yes"]), hard: Array.isArray(x.hard) ? x.hard.filter((h) => HARD.some(([k]) => k === h)) : [], power: oneOf(x.power, POWER.map(([k]) => k)), records: oneOf(x.records, ["yes", "no"]), trust: x.trust === true, trustWhy: str(x.trustWhy, 1e3), note: str(x.note, 2e3) };
  }
  const power = {};
  for (const [k, v] of Object.entries(o.power || {})) if (["more", "less"].includes(v)) power[str(k, 200)] = v;
  return { title: str(o.title, 300), source: str(o.source, 500), reviewer: str(o.reviewer, 200), date: str(o.date, 40), power, duties, answers, text: str(o.text, 5e6) };
}
var cell = (x) => {
  let s = String(x ?? "").replace(/\r?\n/g, " ");
  if (/^[=+\-@\t]/.test(s)) s = "'" + s;
  return /[",;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
var TABLE_HEAD = ["No.", "Section", "Line", "Duty", "Who must do it", "Mark", "Why", "Smallest fix", "Observed by line", "Who would notice", "What they would see", "How soon", "Whom to tell", "Found because"];
function toTable(review, ruleLabel = (r) => r) {
  const rows = review.duties.map((d, i) => {
    const a = current(review.answers[d.id]), r = reviewDuty(d, a);
    return [i + 1, d.section, d.line, dutyText(d), d.who || "Not stated", r.label, r.reasons.join(" ") || (a.trust ? a.trustWhy : ""), r.fixText, r.line, a.observer, a.sign, (SOON.find(([k]) => k === a.soon) || ["", ""])[1].replace("Choose", ""), a.tellSaid === "no" ? "The text does not say" : a.tell, ruleLabel(d.rule)];
  });
  return "\uFEFF" + [TABLE_HEAD, ...rows].map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
}
var dutyText = (d) => (d.lead ? d.lead.replace(/:$/, "") + " … " : "") + d.quote + (d.topics?.length ? ": " + d.topics.join("; ") : "");
var URGENT = ["none", "owner", "unclear", "could", "would", "trust", "open"];
function reportParts(review, max = 6) {
  const s = summaryOf(review.duties, review.answers);
  const sides = sidesOf(review.duties, review.answers, review.power).filter((x) => x.key);
  const list2 = review.duties.map((d, i) => ({ d, i, r: reviewDuty(d, review.answers[d.id]) }));
  for (const x of list2) x.written = !!x.r.line && x.r.result !== "trust";
  const discuss = list2.filter((x) => x.r.fix === "harm" || x.r.fix !== "fine" && !["trust", "open"].includes(x.r.result)).sort((a, b) => URGENT.indexOf(a.r.result) - URGENT.indexOf(b.r.result) || (b.d.kind === "not") - (a.d.kind === "not") || b.r.gaps.length - a.r.gaps.length || a.i - b.i);
  return { summary: s, sides, balance: compareSides(sides), discuss: discuss.slice(0, max), more: Math.max(0, discuss.length - max), trust: list2.filter((x) => x.r.result === "trust"), lines: list2.filter((x) => x.written && x.r.fix === "fine"), list: list2 };
}
function decisions(discuss) {
  const map = /* @__PURE__ */ new Map();
  for (const x of [...discuss.filter((y) => y.r.fix === "line"), ...discuss.filter((y) => y.r.fix !== "line")]) {
    if (!map.has(x.r.fix)) map.set(x.r.fix, { fix: x.r.fix, text: x.r.fixText, items: [] });
    map.get(x.r.fix).items.push(x);
  }
  return [...map.values()].map((g) => ({ ...g, items: [...g.items.filter((x) => x.written), ...g.items.filter((x) => !x.written)] }));
}
var decisionsText = (groups) => {
  const n = groups.reduce((a, g) => a + g.items.length, 0);
  return n === 1 ? "A change could help one duty." : `A change could help ${n} duties. ${groups.length === 1 ? "It is the same kind of change for all." : `There are ${groups.length} kinds of change.`}`;
};
function sideText(s) {
  const n = s.total, marked = n - s.counts.open, seen = `${s.counts.would} would be seen anyway`;
  return `${n} ${n === 1 ? "duty" : "duties"}, ${!marked ? "not marked yet" : marked === n ? seen : `${marked} of them marked, ${seen}`}`;
}
function headline(review) {
  const c = summaryOf(review.duties, review.answers).counts, seen = c.would, after = review.duties.filter((d) => hasObserver(review.answers[d.id])).length;
  const total = review.duties.length - c.open;
  return { seen, total, after, text: `${c.open ? "marked " : ""}${total === 1 ? "duty" : "duties"} would be seen broken if no one checks.${c.trust ? ` ${c.trust} more ${c.trust === 1 ? "is" : "are"} left to trust, on purpose.` : ""}`, more: after > seen ? `If the new lines work in practice, ${after} of ${total} would be seen.` : "" };
}
function reportText(review) {
  const p = reportParts(review, 1e9);
  const out = [`${review.title || "Rulebook"}: who would notice?`, ""];
  out.push([[review.reviewer, review.date].filter(Boolean).join(", "), "The marks are judgements. The limits are at the end."].filter(Boolean).join(". "), "");
  const h = headline(review);
  out.push(`${h.seen} of ${h.total} ${h.text}${h.more ? " " + h.more : ""}`, "");
  if (p.summary.answered < p.summary.total) out.push(`${p.summary.answered} of ${p.summary.total} duties have a mark.`);
  for (const r of RESULT_ORDER) if (p.summary.counts[r]) out.push(`${p.summary.counts[r]}  ${RESULTS[r].label}`);
  if (p.balance.state !== "missing") out.push("", p.balance.text);
  const groups = decisions(p.discuss);
  if (groups.length) out.push("", "What to decide", "", decisionsText(groups), "");
  groups.forEach((g, i) => {
    out.push(`${i + 1}. ${g.text}`);
    for (const { d, r, written } of g.items) out.push(`   - ${dutyText(d)}`, ...g.fix === "line" ? [] : [`     ${r.label}. ${r.reasons.join(" ")}`.trimEnd()], ...written ? [`     ${r.line}`] : []);
    out.push("");
  });
  for (const [title, items] of [["Lines for duties that need no change", p.lines], ["Left to trust, on purpose", p.trust]]) if (items.length) {
    out.push(title, "");
    for (const { d, r } of items) out.push(`- ${dutyText(d)}`, `  ${r.line}`);
    out.push("");
  }
  if (p.sides.length > 1) {
    out.push("Who must do what", "");
    for (const s of p.sides) out.push(`${s.label}: ${sideText(s)}`);
    out.push("");
  }
  out.push(...LIMITS);
  return out.join("\n") + "\n";
}

// cli/observed-by.mjs
var VERSION = true ? "0.22.1" : JSON.parse(fs.readFileSync(new URL("../package.json", import.meta.url), "utf8")).version;
var HELP = `Observed By ${VERSION}
Lists the duties in a set of rules and asks who would notice if one were broken.

  observed-by list <file or folder ...>       show every sentence that looks like a duty
      --likely                                leave out the ones marked "possible"
  observed-by check <file or folder ...>      warn about files that have duties and no "Observed by:" line
      --base <git ref>                        also show what disappeared from that version (for example origin/main)
  observed-by compare <old> <new>             show duties that disappeared or became softer (files or folders)
  observed-by count <file or folder ...>      count files with and without the line
  observed-by export <review.json>            write a saved review as a table or a report
      --as table|report|data                  default: report
  observed-by rules                           show the patterns that find duties

  --json      print data for other programs
  --out FILE  write to a file                 --help    show this text

"check" warns and never blocks. It ends with exit code 0, also after a warning.
Exit code 2 means that it found no file to read.
`;
var OK = /\.(?:txt|md|markdown|docx)$/i;
var missing = [];
function expand(paths) {
  const out = [];
  for (const p of paths) {
    if (!fs.existsSync(p)) {
      warn(`There is no file or folder called ${p}.`);
      missing.push(p);
      continue;
    }
    if (fs.statSync(p).isDirectory()) {
      for (const f of fs.readdirSync(p, { recursive: true }).map(String).sort()) {
        const q = path.join(p, f);
        if (OK.test(f) && !/(?:^|[\\/])(?:node_modules|\.git)[\\/]/.test(q) && fs.statSync(q).isFile()) out.push(q);
      }
    } else out.push(p);
  }
  return [...new Set(out)];
}
async function load(paths) {
  const docs = [];
  for (const f of expand(paths)) {
    try {
      docs.push({ name: f.split(path.sep).join("/"), text: await readFile(f, new Uint8Array(fs.readFileSync(f))) });
    } catch (e) {
      warn(`${f} could not be read. ${e.message}`);
    }
  }
  return docs;
}
var warn = (m) => process.stderr.write(`${m}
`);
var cut2 = (s, n) => s.length > n ? s.slice(0, n - 1) + "…" : s;
var say2 = (d) => (d.lead ? d.lead.replace(/:$/, "") + " … " : "") + d.quote + (d.topics?.length ? ": " + d.topics.join("; ") : "");
function args(argv) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (["--json", "--likely", "--help", "-h", "--version"].includes(a)) o[a.replace(/^-+/, "")] = true;
    else if (["--base", "--out", "--as"].includes(a)) o[a.slice(2)] = argv[++i];
    else o._.push(a);
  }
  return o;
}
async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  const o = args(rest);
  if (cmd === "--version") return print(VERSION);
  if (!cmd || cmd === "--help" || cmd === "-h" || cmd === "help" || o.help || o.h) return print(HELP);
  const write = (s) => o.out ? (fs.writeFileSync(o.out, s), warn(`Written to ${o.out}`)) : print(s);
  if (cmd === "rules") return write(RULES.map((r) => `${r.id.padEnd(12)} ${r.strength.padEnd(9)} ${r.label}
${" ".repeat(23)}Example: ${r.example}
${" ".repeat(23)}Pattern: ${cut2(String(r.re), 160)}`).join("\n") + "\n");
  if (cmd === "list") {
    const docs = await need(o._);
    const all = docs.flatMap((d) => findDuties(d.text, { file: d.name }));
    const shown = all.filter((d) => !o.likely || d.strength === "likely");
    if (o.json) return write(JSON.stringify(shown, null, 2) + "\n");
    const lines = [];
    for (const d of docs) {
      const mine = shown.filter((x) => x.file === d.name), n = all.filter((x) => x.file === d.name).length;
      lines.push(`${d.name}: ${mine.length} ${mine.length === 1 ? "duty" : "duties"}${n > mine.length ? ` and ${n - mine.length} marked "possible"` : ""}`);
      for (const x of mine) lines.push(`  line ${x.line}  ${say2(x)}`, `          Who must do it: ${x.who || "the text does not say"}. Found because: ${ruleById(x.rule).label}${x.strength === "possible" ? " (possible)" : ""}.`);
    }
    return write(lines.join("\n") + "\n");
  }
  if (cmd === "count") {
    const docs = await need(o._);
    const rows = docs.map((d) => ({ file: d.name, line: observerLines(d.text).length > 0, duties: findDuties(d.text).length }));
    const withLine = rows.filter((r) => r.line).length;
    if (o.json) return write(JSON.stringify({ files: rows.length, with: withLine, without: rows.length - withLine, rows }, null, 2) + "\n");
    return write(rows.map((r) => `${r.line ? "has the line " : "no line      "} ${r.file}`).join("\n") + `

${rows.length} files. ${withLine} have an "Observed by:" line. ${rows.length - withLine} do not.
`);
  }
  if (cmd === "compare") {
    if (o._.length !== 2) return fail("Give two files or two folders: observed-by compare old.md new.md");
    const strip = (docs, root2) => docs.map((d) => ({ ...d, name: path.relative(fs.statSync(root2).isDirectory() ? root2 : path.dirname(root2), d.name) || d.name }));
    if (!fs.existsSync(o._[0]) || !fs.existsSync(o._[1])) return fail("One of the two files or folders does not exist.");
    const c = compareVersions(strip(await load([o._[0]]), o._[0]), strip(await load([o._[1]]), o._[1]));
    return write(o.json ? JSON.stringify(c, null, 2) + "\n" : compareText(c, `Compared on ${(/* @__PURE__ */ new Date()).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })} with Observed By ${VERSION}, https://observedby.org.`));
  }
  if (cmd === "export") {
    if (!o._[0]) return fail("Give a saved review: observed-by export review.json --as table");
    const r = fromFile(fs.readFileSync(o._[0], "utf8"));
    return write(o.as === "table" ? toTable(r, (id) => ruleById(id)?.label || "Added by hand") : o.as === "data" ? toFile(r) : reportText(r));
  }
  if (cmd === "check") return check(o, write);
  return fail(`There is no command called "${cmd}". Use --help to see the list.`);
}
async function check(o, write) {
  const docs = await load(o._.length ? o._ : ["."]);
  const gh = process.env.GITHUB_ACTIONS === "true";
  const notes = [];
  const data = (s) => String(s).replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");
  const prop = (s) => data(s).replace(/:/g, "%3A").replace(/,/g, "%2C");
  const add = (file, line, text, level = "warning") => {
    notes.push({ file, line, level, text });
    if (gh) print(`::${level} ${file ? `file=${prop(file)},line=${line},` : ""}title=Observed By::${data(text)}
`);
  };
  for (const p of missing) add("", 0, `There is no file or folder called ${p}. Check the “paths” of this step.`);
  if (!docs.length) process.exitCode = 2;
  for (const d of docs) {
    const duties = findDuties(d.text, { file: d.name }), lines = observerLines(d.text), sure = duties.filter((x) => x.strength === "likely"), n = duties.length, first2 = sure[0];
    const found = `${n} ${n === 1 ? "sentence looks like a duty" : "sentences look like duties"}${sure.length < n ? `, ${sure.length || "none"} of them clearly` : ""}`;
    if (first2 && !lines.length) add(d.name, first2.line, `${found}. The file has no "Observed by:" line. Who would notice if one were broken? Example: “${cut2(say2(first2), 140)}”`);
    else if (n && !lines.length) add(d.name, duties[0].line, `${found}. Is one of them a duty? Example: “${cut2(say2(duties[0]), 140)}”`, "notice");
    else if (n > lines.length) add(d.name, lines[0].line, `${found}. The file has ${lines.length} "Observed by:" ${lines.length === 1 ? "line. Does it cover them all?" : "lines. Do they cover them all?"} “list” shows the duties.`, "notice");
    for (const l of lines) {
      if (l.kind === "empty") add(d.name, l.line, 'The "Observed by:" line is empty. Write who would notice, or “left to trust, on purpose”.');
      if (l.kind === "none" && first2) add(d.name, l.line, `The line says that there is no duty. This sentence reads like one: “${cut2(say2(first2), 140)}”`);
    }
  }
  if (o.base && /^-/.test(o.base)) warn("The value after --base is not a git reference. The comparison was skipped.");
  else if (o.base) {
    const before = [];
    for (const f of /* @__PURE__ */ new Set([...docs.map((d) => d.name), ...listAt(o.base, o._)])) {
      const t = showAt(o.base, f);
      if (t !== null) before.push({ name: f, text: t });
    }
    if (before.length) {
      const c = compareVersions(before, docs);
      const at = docs[0]?.name || "";
      for (const l of c.linesGone) add(l.file || at, 1, `An "Observed by:" line disappeared: “${cut2(l.text, 160)}”`);
      for (const x of c.observersGone) add(x.file && docs.some((d) => d.name === x.file) ? x.file : at, 1, `A duty that lets others notice disappeared: “${cut2(say2(x), 160)}”${x.now ? ` Now: “${cut2(x.now.quote, 100)}”` : ""}${x.similar ? ` Perhaps covered by: “${cut2(x.similar.quote, 100)}”` : ""}`);
      for (const x of c.turned) add(x.after.file && docs.some((d) => d.name === x.after.file) ? x.after.file : at, x.after.line || 1, `A duty now says the opposite. Before: “${cut2(say2(x.before), 140)}”`);
      for (const x of c.softer) add(x.after.file && docs.some((d) => d.name === x.after.file) ? x.after.file : at, x.after.line || 1, `A duty became softer. ${x.why.join(" ")} Before: “${cut2(say2(x.before), 140)}”`, "notice");
      for (const x of c.changed.filter((p) => p.note)) add(x.after.file && docs.some((d) => d.name === x.after.file) ? x.after.file : at, x.after.line || 1, `A duty changed. ${x.note} Before: “${cut2(say2(x.before), 140)}”`, "notice");
      for (const x of c.marks) add(x.after.file && docs.some((d) => d.name === x.after.file) ? x.after.file : at, x.after.line || 1, `The words are the same, but the punctuation is not. ${x.note} Before: “${cut2(say2(x.before), 140)}”`, "notice");
      for (const r of c.rolesGone) add(at, 1, `${r.label} had ${r.duties} ${r.duties === 1 ? "duty" : "duties"} and is no longer mentioned.`);
      for (const m of c.stillMentioned) add(at, 1, `The section “${m.heading}” is gone. The text still mentions it: “${cut2(m.sentence, 140)}”`);
    } else warn(`No earlier version found at ${o.base}. The comparison was skipped.`);
  }
  if (o.json) write(JSON.stringify({ files: docs.length, warnings: notes }, null, 2) + "\n");
  else if (!gh) {
    const w = notes.filter((n) => n.level === "warning").length, m = notes.length - w;
    write(notes.map((n) => `${n.level === "warning" ? "warning" : "note   "}  ${n.file ? `${n.file}:${n.line}  ` : ""}${n.text}`).join("\n") + `${notes.length ? "\n\n" : ""}${docs.length} ${docs.length === 1 ? "file" : "files"} read, ${w} ${w === 1 ? "warning" : "warnings"}, ${m} ${m === 1 ? "note" : "notes"}. This check never blocks.
`);
  }
  if (process.env.GITHUB_STEP_SUMMARY) {
    const md = (s) => s.replace(/\|/g, "\\|").replace(/</g, "&lt;");
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Observed By

${notes.length ? `| | File | Line | Note |
|---|---|---|---|
${notes.map((n) => `| ${n.level} | ${md(n.file)} | ${n.line || ""} | ${md(n.text)} |`).join("\n")}` : "No warnings and no notes."}

This check warns and never blocks. ${LIMITS[0]}
`);
  }
}
var git = (...a) => execFileSync("git", a, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 5e7 });
function showAt(ref, file) {
  if (!/\.(?:txt|md|markdown)$/i.test(file)) return null;
  try {
    return git("show", `${ref}:./${file}`);
  } catch {
    return null;
  }
}
function listAt(ref, paths) {
  try {
    return git("ls-tree", "-r", "--name-only", ref, "--", ...paths.length ? paths : ["."]).split("\n").filter((f) => /\.(?:txt|md|markdown)$/i.test(f));
  } catch {
    return [];
  }
}
async function need(paths) {
  if (!paths.length) fail("Give at least one file or folder.");
  return load(paths);
}
function fail(m) {
  warn(m);
  process.exitCode = 1;
}
function print(s) {
  process.stdout.write(s.endsWith("\n") ? s : s + "\n");
}
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    warn(e.message);
    process.exitCode = process.argv[2] === "check" ? 0 : 1;
  });
}
