"""Self-contained password hash generator: no third-party dependency needed."""
import base64
import hashlib
import secrets
from getpass import getpass


def encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def main():
    print("Saisis un mot de passe administrateur (12 caractères minimum).")
    password = getpass("Mot de passe : ")
    confirm = getpass("Confirmer : ")
    if password != confirm:
        raise SystemExit("Les mots de passe ne correspondent pas")
    if len(password) < 12:
        raise SystemExit("Mot de passe trop court : au moins 12 caractères")
    salt = secrets.token_bytes(16)
    hashed = hashlib.scrypt(password.encode(), salt=salt, n=2**14, r=8, p=1)
    print("Copie cette ligne dans le fichier .env, en conservant les apostrophes :")
    print(f"ADMIN_PASSWORD_HASH='scrypt$16384$8$1${encode(salt)}${encode(hashed)}'")


if __name__ == "__main__":
    main()
