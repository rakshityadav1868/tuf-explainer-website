/* ---------------------------------------------------------------
   The comparison: a threat matrix of update systems against attacks.

   Two separate questions, never mixed:
     1. What can the attacker make a client install?   -> CELLS[row][column].level
        (the worst outcome the attacker can force)
     2. What happens afterwards?                        -> AFTER[row][column]
        (how it gets noticed, and whether clients recover)

   A cell with `split` is safe for some clients and not others: it is drawn
   half green (the safe clients) and half in its level colour.

   Levels: 0 None, 1 Freeze, 2 Rollback, 3 Substitution, 4 Arbitrary.
   Each level has a `headline` (the name shown big: Prevention, Replay
   vulnerable, Arbitrary vulnerable) and, for replay, a `detail` tag.
   Rows were cut from eleven to seven: the checksum log (Go), signed
   packages, Sigsum and Notation are left out. The signed index with expiry
   (a GPG-signed index, as in Debian) was brought back as the GPG row.
   --------------------------------------------------------------- */

export const SCALE = [
  {
    "name": "None",
    "def": "The attack fails.",
    "headline": "Prevention",
    "detail": null
  },
  {
    "name": "Freeze",
    "def": "Misses updates released during the attack.",
    "headline": "Replay vulnerable",
    "detail": "Freeze"
  },
  {
    "name": "Rollback",
    "def": "Gets versions already replaced when the attack began.",
    "headline": "Replay vulnerable",
    "detail": "Rollback"
  },
  {
    "name": "Substitution",
    "def": "Gets any signed artifact, even one it never asked for.",
    "headline": "Replay vulnerable",
    "detail": "Substitution"
  },
  {
    "name": "Arbitrary",
    "def": "Installs whatever the attacker wrote.",
    "headline": "Arbitrary vulnerable",
    "detail": null
  }
];

export const COLUMNS = [
  {
    "id": "net",
    "title": "Network path or mirror",
    "def": "Sits between client and repository.",
    "src": [
      [
        "DigiNotar, 2011",
        "https://en.wikipedia.org/wiki/DigiNotar"
      ],
      [
        "HandBrake, 2017",
        "https://www.theregister.com/2017/05/08/russian_rats_bite_handbrake_osx_download_mirror/"
      ]
    ]
  },
  {
    "id": "bar",
    "title": "foo publishing as bar",
    "def": "Uses foo’s credential to publish bar, with an honest repository. Designs with no per-package signer still let it through when upload rules are loose.",
    "src": [],
    "none": "No confirmed incident"
  },
  {
    "id": "dev",
    "title": "Stolen credential for foo",
    "def": "Publishes as foo’s developer. Only packages that credential can publish are hit, plus everything that depends on them. The release is public on the registry in every row.",
    "src": [
      [
        "npm chalk and debug, 2025",
        "https://endorlabs.com/learn/major-supply-chain-attack-compromises-popular-npm-packages-including-chalk-and-debug"
      ]
    ]
  },
  {
    "id": "repo",
    "title": "Repository compromise",
    "def": "Controls the repository, and can target chosen clients.",
    "src": [
      [
        "RubyGems.org, 2013",
        "https://blog.rubygems.org/2013/01/31/data-verification.html"
      ],
      [
        "Fedora and Red Hat, 2008",
        "https://www.helpnetsecurity.com/2008/08/22/fedora-and-red-hat-servers-compromised"
      ],
      [
        "Notepad++, 2025",
        "https://notepad-plus-plus.org/news/hijacked-incident-info-update/"
      ]
    ]
  }
];

export const FEATURE_LABELS = {
  "auth": "Who may sign",
  "keys": "Signing keys",
  "dev": "Developers manage",
  "fresh": "Freshness",
  "log": "Log",
  "trusts": "Also trusts"
};
export const SHORT_LABELS = {
  "signers": "Signers set by",
  "key": "Developer key",
  "fresh": "Freshness",
  "log": "Log"
};

export const ROWS = [
  {
    "id": "https",
    "name": "HTTPS only",
    "desc": "TLS is the only check.",
    "s": {
      "signers": "Repository",
      "key": "None",
      "fresh": "None",
      "log": "None"
    },
    "f": {
      "auth": "Repository upload rules; the client can’t check",
      "keys": "None",
      "dev": "An account",
      "fresh": "None; stale data goes unnoticed",
      "log": "None",
      "trusts": "Every public TLS certificate authority"
    }
  },
  {
    "id": "idxsig",
    "name": "GPG, signed index with expiry",
    "desc": "A repository key signs an expiring index, as in Debian.",
    "s": {
      "signers": "Repository",
      "key": "None",
      "fresh": "Expiry",
      "log": "None"
    },
    "f": {
      "auth": "Repository upload rules; the client can’t check",
      "keys": "One long-lived repository key, online (server or HSM)",
      "dev": "An account",
      "fresh": "Index expiry; fails closed after it",
      "log": "None",
      "trusts": "Nothing else"
    }
  },
  {
    "id": "sigRepo",
    "name": "Sigstore, repository policy",
    "desc": "The repository says which identity to expect.",
    "s": {
      "signers": "Repository",
      "key": "Ephemeral",
      "fresh": "None",
      "log": "Rekor"
    },
    "f": {
      "auth": "An identity the repository names",
      "keys": "Ephemeral, one per signature",
      "dev": "An OIDC login; no key",
      "fresh": "None; stale data goes unnoticed",
      "log": "Rekor, every signature",
      "trusts": "Fulcio, Rekor and the identity provider"
    }
  },
  {
    "id": "sigPinned",
    "name": "Sigstore, pinned policy",
    "desc": "The client knows which identity to expect.",
    "s": {
      "signers": "Client",
      "key": "Ephemeral",
      "fresh": "None",
      "log": "Rekor"
    },
    "f": {
      "auth": "An identity the client pins, and checks",
      "keys": "Ephemeral, one per signature",
      "dev": "An OIDC login; no key",
      "fresh": "None; stale data goes unnoticed",
      "log": "Rekor, every signature",
      "trusts": "Fulcio, Rekor and the identity provider"
    }
  },
  {
    "id": "tufOnline",
    "name": "TUF, online-signed",
    "desc": "PEP 458, and unclaimed PEP 480 projects.",
    "s": {
      "signers": "Repository",
      "key": "None",
      "fresh": "Expiry",
      "log": "None"
    },
    "f": {
      "auth": "Repository-held roles; upload rules decide per project",
      "keys": "Offline root and targets; online package roles, timestamp and snapshot",
      "dev": "An account",
      "fresh": "Timestamp expiry, often a day; fails closed",
      "log": "None",
      "trusts": "Nothing else"
    }
  },
  {
    "id": "tufClaimed",
    "name": "TUF, developer-signed",
    "desc": "PEP 480 claimed projects.",
    "s": {
      "signers": "Client",
      "key": "Long-lived",
      "fresh": "Expiry",
      "log": "None"
    },
    "f": {
      "auth": "Each project’s developers, optionally k of n; the client checks",
      "keys": "Long-lived developer keys; offline delegations; online timestamp and snapshot",
      "dev": "A long-lived signing key",
      "fresh": "Timestamp expiry; fails closed",
      "log": "None",
      "trusts": "Nothing else"
    }
  },
  {
    "id": "tap18",
    "name": "TUF + Sigstore (TAP 18)",
    "desc": "Developers sign with Sigstore identities.",
    "s": {
      "signers": "Client",
      "key": "Ephemeral",
      "fresh": "Expiry",
      "log": "Rekor"
    },
    "f": {
      "auth": "Each project’s identities, optionally k of n; the client checks",
      "keys": "Ephemeral developer keys; offline delegations; online timestamp and snapshot",
      "dev": "An OIDC login; no key",
      "fresh": "Timestamp expiry; fails closed",
      "log": "Rekor, for developer signatures",
      "trusts": "Fulcio, Rekor and the identity provider"
    }
  }
];

export const CELLS = {
  "https": {
    "net": {
      "level": 4,
      "qualifier": "",
      "protects": "None.",
      "why": "The TLS certificate is the only check, so whoever can impersonate the server, or runs the mirror, can serve anything."
    },
    "bar": {
      "level": 4,
      "qualifier": "Unless uploads are limited per package",
      "protects": "Only clients of a repository that really limits uploads per package.",
      "why": "Nothing in the design says who may publish bar, so it comes down to the repository’s upload rules. Community registries such as PyPI and npm enforce project ownership; plain download servers and internal artifact stores often don’t."
    },
    "dev": {
      "level": 4,
      "qualifier": "",
      "protects": "None of foo’s users.",
      "why": "The repository publishes whatever foo’s account uploads. Recovery means resetting the account and removing the bad versions by hand."
    },
    "repo": {
      "level": 4,
      "qualifier": "",
      "protects": "None.",
      "why": "The repository is the only authority the client has. Targeting just keeps the attack hidden from everyone else."
    }
  },
  "idxsig": {
    "net": {
      "level": 2,
      "qualifier": "Until expiry",
      "protects": "From forged content and substitution: all clients. From rollback: clients that enforce expiry, once the window passes.",
      "why": "The signed index binds names to hashes, so nothing can be forged or swapped. Without a check that each index is newer than the last, any index still inside its expiry can be replayed. After that, clients refuse it."
    },
    "dev": {
      "level": 4,
      "qualifier": "",
      "protects": "None of foo’s users.",
      "why": "The repository lists and signs whatever foo’s account uploads."
    },
    "repo": {
      "level": 4,
      "qualifier": "",
      "protects": "None while the attacker has access.",
      "why": "The signing key, or the HSM’s signing service, is online, so the attacker can sign any index. With an HSM the key isn’t stolen: packages signed after eviction can be trusted without rotating keys, and the HSM’s log shows what was signed, if that log is kept off the repository host."
    },
    "bar": {
      "level": 4,
      "qualifier": "Unless uploads are limited per package",
      "protects": "Only clients of a repository that really limits uploads per package.",
      "why": "One repository key signs the index for everyone, so only the repository’s upload rules decide who may publish bar. Debian, which signs this way, lets any developer upload a new version of another maintainer’s package as a non-maintainer upload."
    }
  },
  "sigRepo": {
    "net": {
      "level": 4,
      "qualifier": "",
      "protects": "None.",
      "why": "The attacker answers in place of the repository, so it also chooses which identity the client should expect, then signs with its own. That signature still lands in Rekor."
    },
    "bar": {
      "level": 0,
      "qualifier": "",
      "protects": "All clients, while the registry is honest.",
      "why": "The registry names one identity for each package, so an honest registry won’t let foo’s workflow stand in for bar’s. On PyPI and npm, only a project’s owners can configure its trusted publishers."
    },
    "dev": {
      "level": 4,
      "qualifier": "",
      "protects": "None of foo’s users.",
      "why": "A signature from foo’s identity, or from foo’s CI, passes the check. It’s public in Rekor, where foo’s real developer can spot a certificate they didn’t request."
    },
    "repo": {
      "level": 4,
      "qualifier": "",
      "protects": "None.",
      "why": "The repository can name any identity for any package, including the attacker’s. The new signatures still land in Rekor, even when only chosen clients are served."
    }
  },
  "sigPinned": {
    "net": {
      "level": 2,
      "qualifier": "",
      "protects": "From forged content: all clients. From rollback: none.",
      "why": "Only the pinned identity’s signatures verify, but Sigstore doesn’t say which version is newest, so old signed versions still pass. One exception: if the compromised TLS key is the identity provider’s and the attacker sits on Fulcio’s path, certificates for any identity become possible, which is arbitrary but logged."
    },
    "bar": {
      "level": 0,
      "qualifier": "",
      "protects": "All clients.",
      "why": "bar is pinned to a different identity."
    },
    "dev": {
      "level": 4,
      "qualifier": "",
      "protects": "None of foo’s users.",
      "why": "The pinned identity is the stolen one. The signature is public in Rekor, where foo’s real developer can spot a certificate they didn’t request."
    },
    "repo": {
      "level": 2,
      "qualifier": "",
      "protects": "From forged content: all clients. From rollback: none.",
      "why": "The repository can’t change who may sign, but it can serve old signed versions and hide new ones. With first-use pinning, a fresh client takes its policy from wherever it first looks, which puts it in the row above."
    }
  },
  "tufOnline": {
    "net": {
      "level": 1,
      "qualifier": "Until expiry",
      "protects": "All clients, once the timestamp expires.",
      "why": "Nothing can be forged without the repository’s keys. The attacker can keep serving the last valid timestamp until it expires, often after a day; then clients refuse it and report the failure."
    },
    "bar": {
      "level": 0,
      "qualifier": "",
      "protects": "All clients, while the registry is honest.",
      "why": "PyPI, which PEP 458 targets, ties each project to its owners, so an honest registry won’t sign foo’s upload of bar. That check comes from PyPI rather than the TUF metadata, whose package roles aren’t per project."
    },
    "dev": {
      "level": 4,
      "qualifier": "",
      "protects": "None of foo’s users.",
      "why": "The repository signs whatever foo’s account uploads."
    },
    "repo": {
      "level": 4,
      "qualifier": "",
      "protects": "None while the attacker has access.",
      "why": "The online keys that sign packages sit on the repository. Afterwards, the offline keys revoke them and clients follow automatically. Old metadata helps reconstruct events only from copies held outside the repository, since the attacker controls its cache."
    }
  },
  "tufClaimed": {
    "net": {
      "level": 1,
      "qualifier": "Until expiry",
      "protects": "All clients, once the timestamp expires.",
      "why": "Nothing can be forged without the repository’s keys. The attacker can keep serving the last valid timestamp until it expires, often after a day; then clients refuse it and report the failure."
    },
    "bar": {
      "level": 0,
      "qualifier": "",
      "protects": "All clients.",
      "why": "Each project is delegated to its own developers’ keys, so foo’s key can’t sign bar. This assumes terminating delegations, so a lookup for bar never falls through to an online role."
    },
    "dev": {
      "level": 4,
      "qualifier": "",
      "protects": "None of foo’s users, or all of them if foo requires more signatures than the attacker holds.",
      "why": "The stolen key signs valid metadata for foo. The repository can replace foo’s keys and clients follow. Metadata history shows what was signed, while the repository keeps it.",
      "split": "Safe if the threshold is higher than the keys stolen."
    },
    "repo": {
      "level": 2,
      "qualifier": "Only fresh clients vulnerable",
      "protects": "From forged content: all clients, if everything they install is a claimed project. From rollback: clients that keep their metadata, below what they’ve seen.",
      "why": "Timestamp and snapshot keys are online, so the attacker can hold back any package and give fresh clients any unexpired combination. Served to everyone, the rollback makes clients that keep their metadata fail, which exposes it; served only to chosen fresh clients, nothing errors anywhere. Holding back lasts until the earliest expiry among root, targets, the claimed role and the project’s own metadata.",
      "split": "Existing clients are safe."
    }
  },
  "tap18": {
    "net": {
      "level": 1,
      "qualifier": "Until expiry",
      "protects": "All clients, once the timestamp expires.",
      "why": "Nothing can be forged without the repository’s keys. The attacker can keep serving the last valid timestamp until it expires, often after a day; then clients refuse it and report the failure."
    },
    "bar": {
      "level": 0,
      "qualifier": "",
      "protects": "All clients.",
      "why": "Each project is delegated to its own identities, so foo’s identity can’t sign bar. This assumes terminating delegations, as for developer-signed TUF."
    },
    "dev": {
      "level": 4,
      "qualifier": "",
      "protects": "None of foo’s users, unless foo’s delegation requires more identities than the attacker controls.",
      "why": "A hijacked identity can sign for foo, but the signature is in Rekor, where TAP 18 asks signers to watch for certificates they didn’t request. The delegating role replaces the identity and clients follow. A compromised identity provider has the same effect for every identity it issues, and is removed from the delegations the same way.",
      "split": "Safe if the threshold is higher than the identities hijacked."
    },
    "repo": {
      "level": 2,
      "qualifier": "Only fresh clients vulnerable",
      "protects": "From forged content: all clients, if everything they install is delegated to identities. From rollback: clients that keep their metadata, below what they’ve seen.",
      "why": "TAP 18 changes who signs targets, not timestamp or snapshot, so this plays out as for developer-signed TUF: the attacker can hold back any package and give fresh clients any unexpired combination. Served to everyone, clients that keep their metadata fail on the rollback; served only to chosen fresh clients, nothing errors.",
      "split": "Existing clients are safe."
    }
  }
};

export const AFTER = {
  "https": {
    "net": {
      "n": "silent"
    },
    "dev": {
      "r": "norevoke",
      "rn": "Nothing marks the bad release as revoked, so a copy a mirror kept still installs."
    },
    "repo": {
      "n": "silent",
      "r": "norevoke",
      "rn": "Nothing marks the attacker’s packages as revoked, so copies a mirror kept still install."
    }
  },
  "idxsig": {
    "net": {
      "n": "closed",
      "nn": "After the expiry window; silent before it."
    },
    "dev": {
      "r": "rec",
      "rn": "Indexes that list the bad release expire, so it can’t be replayed after that."
    },
    "repo": {
      "n": "silent",
      "r": "rekey",
      "rn": "With the key on the server, the attacker can keep signing fresh indexes, so every client needs a new key. With an HSM, the attacker’s indexes expire and clients recover."
    }
  },
  "sigRepo": {
    "net": {
      "n": "logged",
      "nn": "The attacker’s signature lands in Rekor.",
      "r": "rec",
      "rn": "Once the attacker is off the path, clients get the real metadata again, with no manual step."
    },
    "dev": {
      "n": "logged",
      "nn": "The stolen identity’s signature is in Rekor, where foo’s real developer can spot a certificate they didn’t request.",
      "r": "rec",
      "rn": "The repository can name a new identity for foo, and the stolen identity’s signatures stop verifying."
    },
    "repo": {
      "n": "logged",
      "nn": "The attacker’s signatures land in Rekor, even when only chosen clients are served.",
      "r": "rec",
      "rn": "Once the repository names the right identities again, the attacker’s signatures stop verifying."
    }
  },
  "sigPinned": {
    "net": {
      "n": "silent",
      "r": "rec",
      "rn": "Once the attacker is off the path, clients get the real metadata again, with no manual step."
    },
    "dev": {
      "n": "logged",
      "nn": "The stolen identity’s signature is in Rekor, where foo’s real developer can spot a certificate they didn’t request.",
      "r": "repin",
      "rn": "The pinned identity’s signature stays valid, so every client must change the identity it expects to reject it."
    },
    "repo": {
      "n": "silent",
      "r": "rec",
      "rn": "The attacker signed nothing, so nothing is left to reject."
    }
  },
  "tufOnline": {
    "net": {
      "n": "closed",
      "nn": "Once the timestamp expires.",
      "r": "rec",
      "rn": "Once the attacker is off the path, clients get the real metadata again, with no manual step."
    },
    "dev": {
      "r": "rec",
      "rn": "New metadata drops the bad release, and old metadata can’t be replayed past the timestamp’s expiry."
    },
    "repo": {
      "n": "silent",
      "r": "rec",
      "rn": "The offline keys replace the online ones, and clients follow automatically."
    }
  },
  "tufClaimed": {
    "net": {
      "n": "closed",
      "nn": "Once the timestamp expires.",
      "r": "rec",
      "rn": "Once the attacker is off the path, clients get the real metadata again, with no manual step."
    },
    "dev": {
      "r": "rec",
      "rn": "The repository replaces foo’s keys, and clients follow automatically."
    },
    "repo": {
      "n": "silentT",
      "nn": "Served to everyone, clients that keep their metadata fail closed. Served only to chosen fresh clients, nothing errors.",
      "r": "rec",
      "rn": "The offline keys replace the online ones, and clients follow automatically."
    }
  },
  "tap18": {
    "net": {
      "n": "closed",
      "nn": "Once the timestamp expires.",
      "r": "rec",
      "rn": "Once the attacker is off the path, clients get the real metadata again, with no manual step."
    },
    "dev": {
      "n": "logged",
      "nn": "The stolen identity’s signature is in Rekor, where foo’s real developer can spot a certificate they didn’t request.",
      "r": "rec",
      "rn": "The delegating role replaces the identity, and higher-versioned metadata supersedes what was signed."
    },
    "repo": {
      "l": "logged",
      "ln": "The attacker’s signatures land in Rekor, where signers can spot certificates they didn’t request.",
      "r": "rec",
      "rn": "The offline keys replace the online ones, and clients follow automatically."
    }
  }
};

/* How it gets noticed or fixed. "good" ones are a help; "flag" ones are a problem. */
export const GOOD = {
  "closed": [
    "Fails closed",
    "Clients stop and report an error."
  ],
  "logged": [
    "Logged",
    "The attacker’s content is on a public log, for anyone watching."
  ],
  "rec": [
    "Recovers",
    "After cleanup, clients reject what the attacker made, with no manual step."
  ]
};
export const FLAGS = {
  "silent": {
    "text": "Undetected",
    "def": "Nothing signals the attack: no client error and no public record."
  },
  "silentT": {
    "text": "Undetected if targeted",
    "def": "Noticed only if everyone is served the attack."
  },
  "norevoke": {
    "text": "Can’t be revoked",
    "def": "After cleanup, what the attacker made still installs."
  },
  "rekey": {
    "text": "Rekey every client",
    "def": "The repository key has to be replaced by hand on every client."
  },
  "repin": {
    "text": "Re-pin by hand",
    "def": "Every client has to change the key or identity it expects."
  }
};

export const ASSUMPTIONS = [
  "Clients ask for the latest versions. A lockfile would block rollback in every row, so none get credit for it.",
  "Fresh clients, such as CI containers and new installs, keep no metadata between runs.",
];

export const NOTES = [
  'A malicious maintainer, as in <a href="https://en.wikipedia.org/wiki/XZ_Utils_backdoor">xz-utils</a>, is Arbitrary in every row. Only outside review or build provenance helps.',
  'When the client sets signers, foo’s credential can’t publish bar, even through a dishonest repository. With an expiry, stale data fails closed, as <a href="https://mysites.guru/blog/joomla-update-not-possible-offered-update-has-expired/">Joomla’s updater did in June 2026</a>.',
  '<a href="https://peps.python.org/pep-0480/">PEP 480</a> and <a href="https://github.com/theupdateframework/taps/blob/master/tap18.md">TAP 18</a> are drafts. Developer signing protects a client only if everything it installs is developer-signed.',
  'After a repository compromise, only history kept elsewhere can be trusted. <a href="https://blog.rubygems.org/2013/01/31/data-verification.html">RubyGems.org checked against mirrors in 2013</a>.',
];
