import type { Metadata } from "next"
import { LEGAL_CONTACT_EMAIL, LEGAL_UPDATED_AT } from "../contact"

export const metadata: Metadata = { title: "Exclusão de dados · DarkChat" }

export default function DataDeletionPage() {
  return (
    <>
      <h1>Exclusão de dados</h1>
      <p>Última atualização: {LEGAL_UPDATED_AT}</p>
      <p>
        Você pode pedir a exclusão dos seus dados do DarkChat a qualquer
        momento.
      </p>

      <h2>Se você conectou uma conta ao DarkChat</h2>
      <ul>
        <li>
          Dentro do DarkChat, desconecte o canal (Instagram, Facebook ou
          WhatsApp) nas configurações do espaço de trabalho. Os dados ligados a
          ele são apagados.
        </li>
        <li>
          Você também pode remover o acesso pela própria Meta: no Facebook, vá
          em Configurações e privacidade › Configurações › Integrações
          comerciais; no Instagram, em Configurações › Apps e sites. Remova o
          DarkChat.
        </li>
      </ul>

      <h2>Se você conversou com uma conta atendida pelo DarkChat</h2>
      <p>
        Envie um e-mail para{" "}
        <a href={`mailto:${LEGAL_CONTACT_EMAIL}`}>{LEGAL_CONTACT_EMAIL}</a> com
        o assunto “Exclusão de dados” e o seu @ ou número usado na conversa.
        Apagamos as mensagens e os dados do seu perfil em até 30 dias e
        confirmamos por e-mail.
      </p>
    </>
  )
}
