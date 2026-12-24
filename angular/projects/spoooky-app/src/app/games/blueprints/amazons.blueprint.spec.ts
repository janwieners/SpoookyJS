import { AMAZONS_BLUEPRINT } from './amazons.blueprint';

describe('AMAZONS_BLUEPRINT', () => {
  it('exportiert die vier Entities', () => {
    const e = AMAZONS_BLUEPRINT.entities;
    expect(e.white_queen).toBeTruthy();
    expect(e.black_queen).toBeTruthy();
    expect(e.white_arrow).toBeTruthy();
    expect(e.black_arrow).toBeTruthy();
  });

  it('Damen schalten nach dem Zug in den PLACING-Modus (postMove)', () => {
    const move = AMAZONS_BLUEPRINT.entities.white_queen.moves[0];
    const jobs = move.postMove.map((j: any) => j.jobFunction);
    expect(jobs).toContain('Prevent Player Change');
    expect(jobs).toContain('Change Game Mode');
  });

  it('Pfeile sind Platzier-Entities (REACHABLE BY RECENTLY MOVED ENTITY)', () => {
    expect(AMAZONS_BLUEPRINT.entities.white_arrow.mode).toBe('PLACE');
    expect(AMAZONS_BLUEPRINT.entities.white_arrow.placeTo).toBe('REACHABLE BY RECENTLY MOVED ENTITY');
    expect(AMAZONS_BLUEPRINT.entities.black_arrow.mode).toBe('PLACE');
  });

  it('Texturen zeigen auf assets/amazons/', () => {
    expect(AMAZONS_BLUEPRINT.entities.white_queen.representation.texture).toBe('assets/amazons/white_queen.png');
    expect(AMAZONS_BLUEPRINT.entities.black_arrow.representation.texture).toBe('assets/amazons/black_block.png');
  });
});
