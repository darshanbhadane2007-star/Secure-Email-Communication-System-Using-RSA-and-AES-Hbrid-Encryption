from flask import Blueprint, request, jsonify
import sympy

math_bp = Blueprint('math_lab', __name__, url_prefix='/api/math')

def extended_gcd_steps(a, b):
    """Generates human-readable step-by-step trace of Extended Euclidean Algorithm."""
    steps = []
    old_r, r = a, b
    old_s, s = 1, 0
    old_t, t = 0, 1

    while r != 0:
        quotient = old_r // r
        steps.append({
            'equation': f"{old_r} = {quotient} × {r} + {old_r % r}",
            'quotient': quotient,
            'remainder': old_r % r
        })
        old_r, r = r, old_r - quotient * r
        old_s, s = s, old_s - quotient * s
        old_t, t = t, old_t - quotient * t

    return steps, old_s, old_t, old_r

@math_bp.route('/primes', methods=['GET'])
def get_suggested_primes():
    """Returns a list of small-to-medium educational primes for demonstration."""
    sample_primes = [17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97, 101, 103, 107, 109, 113]
    return jsonify({
        'primes': sample_primes,
        'standard_exponents': [3, 5, 17, 257, 65537]
    }), 200

@math_bp.route('/calculate', methods=['POST'])
def calculate_rsa_parameters():
    """
    Given prime p, prime q, and optional exponent e, calculates:
    - n = p * q
    - phi(n) = (p - 1) * (q - 1)
    - Valid public exponents
    - Private key d using modular multiplicative inverse
    - Extended Euclidean Algorithm steps
    """
    data = request.get_json() or {}
    try:
        p = int(data.get('p'))
        q = int(data.get('q'))
    except (TypeError, ValueError):
        return jsonify({'error': 'p and q must be valid positive integers'}), 400

    if not sympy.isprime(p):
        return jsonify({'error': f'{p} is not a prime number!'}), 400
    if not sympy.isprime(q):
        return jsonify({'error': f'{q} is not a prime number!'}), 400
    if p == q:
        return jsonify({'error': 'p and q must be distinct primes!'}), 400

    n = p * q
    phi = (p - 1) * (q - 1)

    # Find valid candidate public exponents
    candidates = []
    for cand in [3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 65537]:
        if 1 < cand < phi and sympy.gcd(cand, phi) == 1:
            candidates.append(cand)

    e = data.get('e')
    d = None
    extended_steps = []
    
    if e is not None:
        try:
            e = int(e)
            if e <= 1 or e >= phi:
                return jsonify({'error': f'Public exponent e must satisfy 1 < e < {phi}'}), 400
            if sympy.gcd(e, phi) != 1:
                return jsonify({'error': f'gcd({e}, {phi}) = {sympy.gcd(e, phi)} != 1. e and φ(n) must be coprime!'}), 400
            
            d = int(sympy.mod_inverse(e, phi))
            steps, s, t, gcd_val = extended_gcd_steps(e, phi)
            extended_steps = steps
        except ValueError as err:
            return jsonify({'error': f'Could not compute modular inverse: {str(err)}'}), 400
    else:
        # Default to first candidate
        if candidates:
            e = candidates[0]
            d = int(sympy.mod_inverse(e, phi))
            steps, s, t, gcd_val = extended_gcd_steps(e, phi)
            extended_steps = steps

    return jsonify({
        'p': p,
        'q': q,
        'n': n,
        'phi': phi,
        'e': e,
        'd': d,
        'candidate_exponents': candidates,
        'extended_euclid_steps': extended_steps,
        'formulas': {
            'modulus': f"n = p × q = {p} × {q} = {n}",
            'totient': f"φ(n) = (p - 1) × (q - 1) = ({p} - 1) × ({q} - 1) = {phi}",
            'congruence': f"d × e ≡ 1 (mod φ(n)) => ({d} × {e}) mod {phi} = {(d * e) % phi if d else '?'}"
        }
    }), 200

@math_bp.route('/simulate', methods=['POST'])
def simulate_rsa_message():
    """
    Simulates encryption and decryption of an integer message m or text character using:
    c = m^e mod n
    recovered_m = c^d mod n
    """
    data = request.get_json() or {}
    try:
        e = int(data.get('e'))
        d = int(data.get('d'))
        n = int(data.get('n'))
        message = data.get('message', '')
    except (TypeError, ValueError):
        return jsonify({'error': 'e, d, n and message are required'}), 400

    results = []
    # If integer
    if isinstance(message, int) or (isinstance(message, str) and message.isdigit()):
        m_val = int(message)
        if m_val >= n:
            return jsonify({'error': f'Message value ({m_val}) must be strictly less than modulus n ({n})!'}), 400
        
        c = pow(m_val, e, n)
        decrypted = pow(c, d, n)
        results.append({
            'original_m': m_val,
            'ciphertext_c': c,
            'decrypted_m': decrypted,
            'encryption_step': f"{m_val}^{e} mod {n} = {c}",
            'decryption_step': f"{c}^{d} mod {n} = {decrypted}",
            'verified': m_val == decrypted
        })
    else:
        # String simulation per character ASCII code
        for char in str(message)[:20]: # limit to 20 chars for display
            m_val = ord(char)
            if m_val >= n:
                return jsonify({'error': f'ASCII character "{char}" ({m_val}) is >= modulus n ({n}). Choose larger primes p and q!'}), 400
            c = pow(m_val, e, n)
            decrypted = pow(c, d, n)
            results.append({
                'char': char,
                'ascii_m': m_val,
                'ciphertext_c': c,
                'decrypted_ascii': decrypted,
                'decrypted_char': chr(decrypted),
                'verified': m_val == decrypted
            })

    return jsonify({
        'results': results,
        'summary': 'All characters encrypted and successfully recovered using modular exponentiation!'
    }), 200
