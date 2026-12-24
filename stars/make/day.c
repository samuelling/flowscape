// The colour of the clear sky, from 18 degrees before sunrise to high noon: sunlight scattered once by air and haze, dimmed by ozone, and what has been scattered more often after that (after S. Hillaire 2020).
// Writes, for every height of the Sun, a map of the sky: across, the angle from the Sun's compass direction (its square root); up, the height above the horizon (its square root). 17 wavelengths each.
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#define RG 6371.0
#define RT 6471.0
#define PI 3.14159265358979
enum { NL = 17, NA = 48, NV = 32, NS = 48, HH = 28, HM = 72, NM = 256 };
static double bR[NL], bM[NL], eM[NL], aO[NL], sunI[NL];
static void dens(double h, double *d) { if (h < 0) h = 0; d[0] = exp(-h / 8.0); d[1] = exp(-h / 1.2); double o = 1 - fabs(h - 25) / 15; d[2] = o > 0 ? o : 0; }
// optical depths from a point (r, cos of the zenith angle) to the edge of the air; 0 if the Earth is in the way. Steps are short near the lowest point
static int out(double r, double mu, double *t, int n) {
  double q = r * r * (mu * mu - 1), Dg = q + RG * RG, Dt = q + RT * RT; if (mu < 0 && Dg > 0) return 0; double L = -r * mu + sqrt(Dt), mid = mu < 0 ? -r * mu : 0; t[0] = t[1] = t[2] = 0;
  for (int part = 0; part < 2; part++) { double len = part ? L - mid : mid; if (len <= 0) continue; for (int i = 0; i < n; i++) { double a = (double)i / n, b = (double)(i + 1) / n; a *= a; b *= b; double s = (a + b) * .5 * len, ds = (b - a) * len, x = part ? mid + s : mid - s, h = sqrt(r * r + x * x + 2 * r * x * mu) - RG, d[3]; dens(h, d); for (int k = 0; k < 3; k++) t[k] += d[k] * ds; } } return 1;
}
static double PSI[HH][HM][NL];
static double hh(int i) { double a = (double)i / (HH - 1); return .01 + 99.8 * a * a; }
static double mm(int j) { return -.35 + 1.35 * j / (HM - 1); }
static void psi(double h, double m, double *o) { double a = sqrt(fmax(0, h - .01) / 99.8) * (HH - 1), b = (m + .35) / 1.35 * (HM - 1); if (a > HH - 1.001) a = HH - 1.001; if (b < 0) b = 0; if (b > HM - 1.001) b = HM - 1.001; int i = a, j = b; a -= i; b -= j; for (int l = 0; l < NL; l++) o[l] = (PSI[i][j][l] * (1 - a) + PSI[i + 1][j][l] * a) * (1 - b) + (PSI[i][j + 1][l] * (1 - a) + PSI[i + 1][j + 1][l] * a) * b; }
int main(int c, char **v) {
  static const double oz[NL] = { 0, .01, .05, .2, .45, .95, 1.6, 2.6, 3.4, 4.7, 4.7, 4.6, 3.4, 2.4, 1.7, 1.1, .7 };
  for (int l = 0; l < NL; l++) { double w = .39 + .02 * l; bR[l] = .013558 * pow(.55 / w, 4.08); bM[l] = .0036 * pow(.55 / w, 1.2); eM[l] = bM[l] * 1.1; aO[l] = oz[l] * 1e-21 * 8.07e18 / 15.0; double x = 14387.77 / (w * 5800); sunI[l] = 1 / (pow(w, 5) * (exp(x) - 1)); } { double k = sunI[8]; for (int l = 0; l < NL; l++) sunI[l] /= k; }
  // light that has been round more than once
  for (int i = 0; i < HH; i++) for (int j = 0; j < HM; j++) { double r = RG + hh(i), ms = mm(j), ss = sqrt(fmax(0, 1 - ms * ms)), L2[NL] = {0}, F[NL] = {0};
    for (int a = 0; a < 16; a++) for (int b = 0; b < 8; b++) { double mu = -1 + 2 * (a + .5) / 16, sn = sqrt(1 - mu * mu), ph = (b + .5) / 8 * PI, dx = sn * cos(ph), Dg = r * r * (mu * mu - 1) + RG * RG, Dt = r * r * (mu * mu - 1) + RT * RT; int g = mu < 0 && Dg > 0; double L = g ? -r * mu - sqrt(Dg) : -r * mu + sqrt(Dt), tv[3] = {0}; int N = 28;
      for (int k = 0; k < N; k++) { double u0 = (double)k / N, u1 = (double)(k + 1) / N; u0 *= u0; u1 *= u1; double s = (u0 + u1) * .5 * L, ds = (u1 - u0) * L, R = sqrt(r * r + s * s + 2 * r * s * mu), d[3], ts[3]; dens(R - RG, d); for (int q = 0; q < 3; q++) tv[q] += d[q] * ds * .5; double m1 = (r * ms + s * (mu * ms + dx * ss)) / R; int lit = out(R, m1, ts, 10);
        for (int l = 0; l < NL; l++) { double T = exp(-(bR[l] * tv[0] + eM[l] * tv[1] + aO[l] * tv[2])), sc = bR[l] * d[0] + bM[l] * d[1]; F[l] += T * sc * ds; if (lit) L2[l] += T * sc * ds * sunI[l] * exp(-(bR[l] * ts[0] + eM[l] * ts[1] + aO[l] * ts[2])) / (4 * PI); } for (int q = 0; q < 3; q++) tv[q] += d[q] * ds * .5; }
      if (g) { double m1 = (r * ms + L * (mu * ms + dx * ss)) / RG, ts[3]; if (m1 > 0 && out(RG + .001, m1, ts, 10)) for (int l = 0; l < NL; l++) L2[l] += exp(-(bR[l] * (tv[0] + ts[0]) + eM[l] * (tv[1] + ts[1]) + aO[l] * (tv[2] + ts[2]))) * sunI[l] * m1 * .15 / PI; } }
    for (int l = 0; l < NL; l++) { double f = F[l] / 128, s = L2[l] / 128; PSI[i][j][l] = s / (1 - fmin(f, .95)); } }
  static double SA[NS]; { int n = 0; for (int i = 0; i < 10; i++) SA[n++] = -18 + i; for (int i = 0; i <= 32; i++) SA[n++] = -8 + .5 * i; double e[5] = { 11, 16, 24, 38, 62 }; for (int i = 0; i < 5; i++) SA[n++] = e[i]; }
  FILE *f = fopen(v[1], "wb"); fwrite(SA, 8, NS, f);
  for (int s = 0; s < NS; s++) { double sa = SA[s] * PI / 180; for (int y = 0; y < NV; y++) for (int x = 0; x < NA; x++) {
      double e = (double)y / (NV - 1), al = fmax(e * e * PI / 2, .0012), z = (double)x / (NA - 1), az = z * z * PI, r = RG + .05, mu = sin(al), cs = sin(al) * sin(sa) + cos(al) * cos(sa) * cos(az), L = -r * mu + sqrt(r * r * (mu * mu - 1) + RT * RT), tv[3] = {0}; float I[NL]; double J[NL] = {0}; int N = 72; double pR = 3 / (16 * PI) * (1 + cs * cs), gg = .76, pM = 3 / (8 * PI) * (1 - gg * gg) * (1 + cs * cs) / ((2 + gg * gg) * pow(1 + gg * gg - 2 * gg * cs, 1.5));
      for (int k = 0; k < N; k++) { double u0 = (double)k / N, u1 = (double)(k + 1) / N; u0 = pow(u0, 1.7); u1 = pow(u1, 1.7); double p = (u0 + u1) * .5 * L, ds = (u1 - u0) * L, R = sqrt(r * r + p * p + 2 * r * p * mu), d[3], ts[3], ps[NL]; dens(R - RG, d); for (int q = 0; q < 3; q++) tv[q] += d[q] * ds * .5; double m1 = (r * sin(sa) + p * cs) / R; int lit = out(R, m1, ts, 22); psi(R - RG, m1, ps);
        for (int l = 0; l < NL; l++) { double T = exp(-(bR[l] * tv[0] + eM[l] * tv[1] + aO[l] * tv[2])), a = 0; if (lit) a = sunI[l] * exp(-(bR[l] * ts[0] + eM[l] * ts[1] + aO[l] * ts[2])) * (bR[l] * d[0] * pR + bM[l] * d[1] * pM); a += ps[l] * (bR[l] * d[0] + bM[l] * d[1]); J[l] += T * a * ds; } for (int q = 0; q < 3; q++) tv[q] += d[q] * ds * .5; }
      for (int l = 0; l < NL; l++) I[l] = J[l]; fwrite(I, 4, NL, f); }
    // the Sun itself, through the air
    float S[NL]; double ts[3]; double sm = sin(fmax(sa, .001)); out(RG + .05, sm, ts, 60); for (int l = 0; l < NL; l++) S[l] = sunI[l] * exp(-(bR[l] * ts[0] + eM[l] * ts[1] + aO[l] * ts[2])); fwrite(S, 4, NL, f); }
  fclose(f); return 0; }
