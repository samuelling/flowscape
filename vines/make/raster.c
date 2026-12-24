// Draws small smooth surfaces, one over the other, for plants.py. Nearest wins; both sides of a petal count. Then every pixel looks round itself to see how much of the sky the others take.
#include <math.h>
#include <stdlib.h>
#include <string.h>
// V: x,y,z, nx,ny,nz, r,g,b, glow per corner; x and y in pixels, z towards the eye in the same unit. T: three corners each. O: r,g,b, nx,ny,nz, cover, sky, glow per pixel
void draw(const float *V, const int *T, int nt, int S, float *O, float reach) {
  float *Z = malloc(sizeof(float) * S * S); for (int i = 0; i < S * S; i++) Z[i] = -1e9f; memset(O, 0, sizeof(float) * S * S * 9);
  for (int t = 0; t < nt; t++) {
    const float *a = V + T[t * 3] * 10, *b = V + T[t * 3 + 1] * 10, *c = V + T[t * 3 + 2] * 10; float area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (fabsf(area) < 1e-9f) continue;
    int x0 = floorf(fminf(a[0], fminf(b[0], c[0]))), x1 = ceilf(fmaxf(a[0], fmaxf(b[0], c[0]))), y0 = floorf(fminf(a[1], fminf(b[1], c[1]))), y1 = ceilf(fmaxf(a[1], fmaxf(b[1], c[1]))); if (x0 < 0) x0 = 0; if (y0 < 0) y0 = 0; if (x1 > S - 1) x1 = S - 1; if (y1 > S - 1) y1 = S - 1;
    for (int y = y0; y <= y1; y++) for (int x = x0; x <= x1; x++) {
      float px = x + .5f, py = y + .5f, u = ((b[0] - px) * (c[1] - py) - (b[1] - py) * (c[0] - px)) / area, v = ((c[0] - px) * (a[1] - py) - (c[1] - py) * (a[0] - px)) / area, w = 1 - u - v; if (u < -1e-4f || v < -1e-4f || w < -1e-4f) continue; float z = a[2] * u + b[2] * v + c[2] * w; if (z <= Z[y * S + x]) continue; Z[y * S + x] = z;
      float *o = O + (y * S + x) * 9, q[10]; for (int i = 3; i < 10; i++) q[i] = a[i] * u + b[i] * v + c[i] * w; float l = sqrtf(q[3] * q[3] + q[4] * q[4] + q[5] * q[5]) + 1e-9f, s = q[5] < 0 ? -1 : 1; o[0] = q[6]; o[1] = q[7]; o[2] = q[8]; o[3] = q[3] / l * s; o[4] = q[4] / l * s; o[5] = q[5] / l * s; o[6] = 1; o[8] = q[9];
    } }
  for (int y = 0; y < S; y++) for (int x = 0; x < S; x++) { float *o = O + (y * S + x) * 9; if (o[6] == 0) continue; float z = Z[y * S + x], sum = 0; for (int k = 0; k < 16; k++) { float an = k * .3927f + (x * 7 + y * 13) % 5 * .08f, top = 0; for (int r = 1; r <= 6; r++) { float d = reach * r * r / 36.f + 1; int X = x + cosf(an) * d, Y = y + sinf(an) * d; if (X < 0 || Y < 0 || X >= S || Y >= S) break; float e = (Z[Y * S + X] - z) / d; if (Z[Y * S + X] > -1e8f && e > top) top = e * (1.f - .4f * r / 6.f); } sum += top / sqrtf(1 + top * top); } o[7] = 1 - sum / 16; }
  free(Z);
}
