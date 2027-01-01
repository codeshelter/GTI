# Taksi biru: since 2025 the big fleet runs seven-seaters only, so the taxi is the family car in light blue with a roof lamp
from kit import *; import car
def build():
    mat('plate', (.98, .74, .04), .4); mat('sign', (.95, .93, .80), .4); mat('inkb', (.02, .10, .42), .4); mat('inkw', (.96, .96, .94), .4); car.build((.035, .27, .66))
    k = solid(lambda x, s, z: rmax(rmax(np.abs(x) - .20 + .25 * (z - 1.70), np.abs(s + .05) - .065 + .2 * (z - 1.70), .03), np.abs(z - 1.755) - .065, .02), (-.24, -.15, 1.66), (.24, .05, 1.84), .006, 3); put('sign', k.V, k.F, 'sign', k.normals())
    for sd in (1, -1):
        text('nob', 'TAKSI', .075, 'inkb', (0, -.05 + .058 * sd, 1.752), (84, 0, 0 if sd > 0 else 180), .0006, FONT)
        text('no', 'Taksi Biru', .150, 'inkw', (.8655 * sd, .34, .72), (97, 0, 90 * sd), .0006, FONT); text('no', 'NK 1945', .075, 'inkw', (.8655 * sd, -.60, .72), (97, 0, 90 * sd), .0006, FONT)
    text('nob', 'Taksi Biru', .085, 'inkw', (.36, -2.191, .62), (90, 0, 180), .0006, FONT)
