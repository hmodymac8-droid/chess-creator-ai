import { describe, expect, it } from "vitest";
import {
  DEFAULT_RULES, apply, bestMove, hasRoyal, inCheck, initialBoard, legalMoves, legalMovesFrom, lost, outcome, piecesInPlay,
  type Board, type Cell, type Rules,
} from "@/lib/engine";

const minor: Rules = {
  ...DEFAULT_RULES,
  name: "Knights, bishops and pawns",
  setup: {
    back: [null, "N", "B", null, null, "B", "N", null],
    pawns: ["P", "P", "P", "P", "P", "P", "P", "P"],
  },
};

describe("custom setups", () => {
  it("places only the pieces from the setup, mirrored for both sides", () => {
    const b = initialBoard(minor);
    expect(b[7]![0]).toBeNull();
    expect(b[7]![1]).toMatchObject({ t: "N", c: "w" });
    expect(b[0]![2]).toMatchObject({ t: "B", c: "b" });
    expect(b.flat().filter((x) => x?.t === "K")).toHaveLength(0);
    expect(piecesInPlay(minor)).toEqual(["B", "N", "P"]);
  });

  it("without a king, a side loses only when all its pieces are gone", () => {
    expect(hasRoyal(minor)).toBe(false);
    const b = initialBoard(minor);
    expect(lost(b, minor, "w")).toBe(false);
    const onlyBlack = b.map((row) => row.map((x) => (x?.c === "w" ? null : x)));
    expect(lost(onlyBlack, minor, "w")).toBe(true);
  });


  it("promotes pawns to the strongest piece in play", () => {
    const b = initialBoard(minor).map((row) => row.map(() => null)) as ReturnType<typeof initialBoard>;
    b[1]![0] = { t: "P", c: "w" };
    const nb = apply(b, { fr: 1, fc: 0, tr: 0, tc: 0 }, minor);
    expect(nb[0]![0]?.t).toBe("B"); // bishop and knight are both 3; first strongest wins
  });

  it("the engine finds a move in a kingless variant", () => {
    expect(bestMove(initialBoard(minor), minor, 2)).not.toBeNull();
  });
});

// Build a board from squares like { e1: "wK", e8: "bK" }.
const R = DEFAULT_RULES;
function pos(sq: Record<string, string>): Board {
  const b: Board = Array.from({ length: 8 }, () => Array<Cell>(8).fill(null));
  for (const [k, v] of Object.entries(sq)) {
    const c = k.charCodeAt(0) - 97, r = 8 - Number(k[1]);
    b[r]![c] = { t: v[1] as never, c: v[0] as never, moved: true };
  }
  return b;
}
const at = (s: string) => [8 - Number(s[1]), s.charCodeAt(0) - 97] as const;
const ply = (from: string, to: string) => { const [fr, fc] = at(from), [tr, tc] = at(to); return { fr, fc, tr, tc }; };

describe("check and checkmate", () => {
  it("fool's mate is checkmate, not king capture", () => {
    let b = initialBoard(R);
    for (const [f, t] of [["f2", "f3"], ["e7", "e5"], ["g2", "g4"], ["d8", "h4"]]) b = apply(b, ply(f!, t!), R);
    expect(hasRoyal(R)).toBe(true);
    expect(inCheck(b, R, "w")).toBe(true);
    expect(legalMoves(b, R, "w")).toHaveLength(0);
    expect(outcome(b, R, "w")).toEqual({ winner: "b", reason: "checkmate" });
    expect(lost(b, R, "w")).toBe(true);
  });

  it("stalemate is a draw", () => {
    const b = pos({ a8: "bK", b6: "wQ", c7: "wK" });
    expect(inCheck(b, R, "b")).toBe(false);
    expect(outcome(b, R, "b")).toEqual({ winner: null, reason: "stalemate" });
    expect(lost(b, R, "b")).toBe(false);
  });

  it("the king cannot step into check", () => {
    const b = pos({ e1: "wK", d8: "bR", h8: "bK" });
    const dests = legalMovesFrom(b, R, ...at("e1")).map((m) => m.tc);
    expect(dests).not.toContain(3); // d-file is covered by the rook
  });

  it("a pinned piece cannot move", () => {
    const b = pos({ e1: "wK", e2: "wB", e8: "bR", h8: "bK" });
    expect(legalMovesFrom(b, R, ...at("e2"))).toHaveLength(0);
  });

  it("you must get out of check", () => {
    const b = pos({ e1: "wK", a2: "wP", e8: "bR", h8: "bK" });
    expect(inCheck(b, R, "w")).toBe(true);
    expect(legalMovesFrom(b, R, ...at("a2"))).toHaveLength(0);
    expect(legalMoves(b, R, "w").every((m) => m.fr === 7 && m.fc === 4)).toBe(true);
  });

  it("a king is never a legal capture target", () => {
    // Illegal position on purpose: white to move with the black king attacked.
    const b = pos({ e1: "wK", e4: "wR", e8: "bK" });
    expect(legalMoves(b, R, "w").some((m) => m.tr === 0 && m.tc === 4)).toBe(false);
  });

  it("the engine only plays legal moves and finds none when mated", () => {
    const b = pos({ e8: "bK", e7: "bN", e1: "wR", a1: "wK" });
    const m = bestMove(b, R, 2)!;
    expect(legalMoves(b, R, "b")).toContainEqual(m);
    const mated = pos({ h8: "bK", g7: "wQ", f6: "wK" });
    expect(bestMove(mated, R, 2)).toBeNull();
    expect(outcome(mated, R, "b")?.reason).toBe("checkmate");
  });

  it("kingless variants with no moves are not a result", () => {
    const b = pos({ a5: "bP", a4: "wP" });
    expect(outcome(b, minor, "b")).toBeNull();
    expect(bestMove(b, minor, 2)).toBeNull();
  });

  it("the opening position is not check", () => {
    const b = initialBoard(R);
    expect(inCheck(b, R, "w")).toBe(false);
    expect(legalMoves(b, R, "w")).toHaveLength(20);
    expect(outcome(b, R, "w")).toBeNull();
  });
});
