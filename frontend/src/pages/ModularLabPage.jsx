import React, { useState, useEffect } from 'react';
import { 
  Binary, 
  Cpu, 
  Calculator, 
  CheckCircle, 
  AlertCircle, 
  ArrowRight, 
  RefreshCw,
  Sparkles,
  BookOpen
} from 'lucide-react';
import api from '../services/api';

export default function ModularLabPage() {
  const [primesList, setPrimesList] = useState([]);
  const [p, setP] = useState(61);
  const [q, setQ] = useState(53);
  const [eVal, setEVal] = useState(17);

  // Calculation results from SymPy backend
  const [calcData, setCalcData] = useState(null);
  const [loadingCalc, setLoadingCalc] = useState(false);
  const [calcError, setCalcError] = useState(null);

  // Simulation state
  const [simMessage, setSimMessage] = useState('CRYPTO');
  const [simResults, setSimResults] = useState(null);
  const [simulating, setSimulating] = useState(false);
  const [simError, setSimError] = useState(null);

  // Fetch standard primes on mount
  useEffect(() => {
    const fetchPrimes = async () => {
      try {
        const res = await api.get('/math/primes');
        setPrimesList(res.data.primes);
      } catch (err) {
        console.error('Failed to load primes list', err);
      }
    };
    fetchPrimes();
  }, []);

  // Run calculation when p, q, or e changes
  const runCalculation = async () => {
    setLoadingCalc(true);
    setCalcError(null);
    try {
      const res = await api.post('/math/calculate', {
        p: Number(p),
        q: Number(q),
        e: Number(eVal)
      });
      setCalcData(res.data);
      if (res.data.e) {
        setEVal(res.data.e);
      }
    } catch (err) {
      setCalcError(err.response?.data?.error || 'Calculation error');
    } finally {
      setLoadingCalc(false);
    }
  };

  useEffect(() => {
    runCalculation();
  }, [p, q]);

  // Run RSA message simulation
  const handleSimulate = async (e) => {
    e?.preventDefault();
    if (!calcData || !calcData.d) return;
    setSimulating(true);
    setSimError(null);
    try {
      const res = await api.post('/math/simulate', {
        p: calcData.p,
        q: calcData.q,
        n: calcData.n,
        e: calcData.e,
        d: calcData.d,
        message: simMessage
      });
      setSimResults(res.data);
    } catch (err) {
      setSimError(err.response?.data?.error || 'Simulation error');
    } finally {
      setSimulating(false);
    }
  };

  useEffect(() => {
    if (calcData && calcData.d) {
      handleSimulate();
    }
  }, [calcData]);

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="pb-4 border-b border-slate-200 dark:border-navy-800">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-lg bg-indigo-100 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <Binary className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-navy-900 dark:text-white">
              Modular Arithmetic & RSA Cryptography Laboratory
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Interactive discrete mathematics environment powered by Python SymPy.
            </p>
          </div>
        </div>
      </div>

      {/* Step 1: Prime Selection */}
      <div className="bg-white dark:bg-navy-900 rounded-2xl p-6 border border-slate-200 dark:border-navy-800 shadow-soft space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-navy-800">
          <div className="flex items-center space-x-2">
            <span className="w-6 h-6 rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-300 font-bold text-xs flex items-center justify-center">
              1
            </span>
            <h3 className="font-bold text-sm text-navy-900 dark:text-white">
              Prime Number Selection (p and q)
            </h3>
          </div>
          <span className="text-[11px] text-slate-400">p and q must be distinct primes</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              Select or Enter Prime p
            </label>
            <div className="flex items-center space-x-2">
              <select
                value={p}
                onChange={(e) => setP(Number(e.target.value))}
                className="w-1/2 px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-800 text-navy-950 dark:text-white focus:outline-none"
              >
                {primesList.map((prime) => (
                  <option key={`p-${prime}`} value={prime}>
                    {prime}
                  </option>
                ))}
              </select>
              <input
                type="number"
                value={p}
                onChange={(e) => setP(Number(e.target.value))}
                placeholder="Custom p"
                className="w-1/2 px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-800 text-navy-950 dark:text-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              Select or Enter Prime q
            </label>
            <div className="flex items-center space-x-2">
              <select
                value={q}
                onChange={(e) => setQ(Number(e.target.value))}
                className="w-1/2 px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-800 text-navy-950 dark:text-white focus:outline-none"
              >
                {primesList.map((prime) => (
                  <option key={`q-${prime}`} value={prime}>
                    {prime}
                  </option>
                ))}
              </select>
              <input
                type="number"
                value={q}
                onChange={(e) => setQ(Number(e.target.value))}
                placeholder="Custom q"
                className="w-1/2 px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-800 text-navy-950 dark:text-white focus:outline-none"
              />
            </div>
          </div>
        </div>

        {calcError && (
          <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300 flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{calcError}</span>
          </div>
        )}
      </div>

      {/* Step 2: Modulus & Euler's Totient */}
      {calcData && (
        <div className="bg-white dark:bg-navy-900 rounded-2xl p-6 border border-slate-200 dark:border-navy-800 shadow-soft space-y-4">
          <div className="flex items-center space-x-2 pb-3 border-b border-slate-100 dark:border-navy-800">
            <span className="w-6 h-6 rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-300 font-bold text-xs flex items-center justify-center">
              2
            </span>
            <h3 className="font-bold text-sm text-navy-900 dark:text-white">
              Modulus (n) & Euler's Totient Function φ(n)
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-200/80 dark:border-navy-700 space-y-2">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">RSA Modulus (n = p × q)</span>
              <p className="font-mono text-2xl font-extrabold text-blue-600 dark:text-blue-400">
                {calcData.n}
              </p>
              <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                {calcData.formulas?.modulus}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-200/80 dark:border-navy-700 space-y-2">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Euler's Totient φ(n) = (p-1)(q-1)</span>
              <p className="font-mono text-2xl font-extrabold text-indigo-600 dark:text-indigo-400">
                {calcData.phi}
              </p>
              <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                {calcData.formulas?.totient}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Step 3: Public Exponent (e) & Private Inverse (d) */}
      {calcData && (
        <div className="bg-white dark:bg-navy-900 rounded-2xl p-6 border border-slate-200 dark:border-navy-800 shadow-soft space-y-4">
          <div className="flex items-center space-x-2 pb-3 border-b border-slate-100 dark:border-navy-800">
            <span className="w-6 h-6 rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-300 font-bold text-xs flex items-center justify-center">
              3
            </span>
            <h3 className="font-bold text-sm text-navy-900 dark:text-white">
              Key Pair Derivation: Public Exponent (e) and Private Exponent (d)
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Select Public Exponent e (coprime to φ(n))
              </label>
              <select
                value={eVal}
                onChange={(e) => {
                  setEVal(Number(e.target.value));
                  runCalculation();
                }}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-800 text-navy-950 dark:text-white focus:outline-none"
              >
                {calcData.candidate_exponents?.map((cand) => (
                  <option key={cand} value={cand}>
                    e = {cand} {cand === 65537 ? '(Industry Standard 2^16 + 1)' : ''}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-400 mt-1 font-mono">
                gcd({calcData.e}, {calcData.phi}) = 1 (Coprime verified)
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-200/80 dark:border-navy-700">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Calculated Private Exponent (d = e⁻¹ mod φ(n))
              </span>
              <p className="font-mono text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
                {calcData.d}
              </p>
              <p className="font-mono text-xs text-slate-500 dark:text-slate-400 mt-1">
                {calcData.formulas?.congruence}
              </p>
            </div>
          </div>

          {/* Extended Euclidean Steps */}
          {calcData.extended_euclid_steps?.length > 0 && (
            <div className="mt-4 p-4 rounded-xl bg-slate-900 text-slate-300 font-mono text-xs space-y-1 overflow-x-auto">
              <p className="text-emerald-400 font-bold mb-2">// Extended Euclidean Algorithm Trace:</p>
              {calcData.extended_euclid_steps.map((st, i) => (
                <p key={i} className="text-slate-300">
                  Step {i + 1}: {st.equation}
                </p>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Step 4: Step-by-Step Encryption & Decryption Simulation */}
      {calcData && calcData.d && (
        <div className="bg-white dark:bg-navy-900 rounded-2xl p-6 border border-slate-200 dark:border-navy-800 shadow-soft space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-navy-800">
            <div className="flex items-center space-x-2">
              <span className="w-6 h-6 rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-300 font-bold text-xs flex items-center justify-center">
                4
              </span>
              <h3 className="font-bold text-sm text-navy-900 dark:text-white">
                Live RSA Encryption & Decryption Simulation
              </h3>
            </div>
            <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400">
              c = m^e mod n &bull; m = c^d mod n
            </span>
          </div>

          <form onSubmit={handleSimulate} className="flex gap-2">
            <input
              type="text"
              value={simMessage}
              onChange={(e) => setSimMessage(e.target.value)}
              placeholder="Enter message to encrypt..."
              className="flex-1 px-3.5 py-2 text-xs rounded-xl border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-800 text-navy-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="submit"
              disabled={simulating}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-md shadow-blue-500/20 transition"
            >
              Simulate
            </button>
          </form>

          {simError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300 flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{simError}</span>
            </div>
          )}

          {simResults && simResults.results && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-slate-50 dark:bg-navy-800 text-slate-500 dark:text-slate-400 text-[10px] uppercase">
                  <tr>
                    <th className="p-2.5 rounded-l-lg">Char</th>
                    <th className="p-2.5">ASCII m</th>
                    <th className="p-2.5">Encryption (m^e mod n)</th>
                    <th className="p-2.5">Ciphertext c</th>
                    <th className="p-2.5">Decryption (c^d mod n)</th>
                    <th className="p-2.5 rounded-r-lg text-right">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-navy-800">
                  {simResults.results.map((r, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-navy-800/40">
                      <td className="p-2.5 font-bold text-navy-900 dark:text-white font-sans">{r.char || r.original_m}</td>
                      <td className="p-2.5 text-blue-600 dark:text-blue-400">{r.ascii_m || r.original_m}</td>
                      <td className="p-2.5 text-slate-500 dark:text-slate-400">{r.encryption_step}</td>
                      <td className="p-2.5 font-bold text-indigo-600 dark:text-indigo-400">{r.ciphertext_c}</td>
                      <td className="p-2.5 text-slate-500 dark:text-slate-400">{r.decryption_step}</td>
                      <td className="p-2.5 text-right font-bold text-emerald-600 dark:text-emerald-400 font-sans">
                        {r.decrypted_char || r.decrypted_m} ✓
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
