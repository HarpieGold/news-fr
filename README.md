# News FR
Relaie en français les annonces d'un salon Discord anglophone.

Secrets à créer (Settings > Secrets and variables > Actions) : `DISCORD_TOKEN`, `SALON_SOURCE`, `SALON_NEWS`, et facultatifs `SALON_PATCH`, `SALON_LEAKS`.

Traduction locale, sans service extérieur :
- modèle [Hy-MT3 7B](https://huggingface.co/tencent/Hy-MT3-7B-GGUF) de Tencent (Apache 2.0), lancé par [llama.cpp](https://github.com/ggml-org/llama.cpp) (MIT) ; une copie est jointe à la version `modele-1` ;
- en secours, moteur [Bergamot](https://github.com/browsermt/bergamot-translator) et modèle Firefox Translations de Mozilla, licence MPL-2.0 (voir `mt/`).
