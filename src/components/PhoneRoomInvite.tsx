import { QRCodeSVG } from 'qrcode.react';
import { buildWhatsAppChatHref } from '../lib/whatsappShare';
import { BRAND_NAME } from '../shared/brand';
import { NumberPlate } from './kit/NumberPlate';
import { MessageCircle } from './icons';

/** How others get in when there is no TV to show the code: the code, a QR code and a link to send. */
export function PhoneRoomInvite({ code, sw }: { code: string; sw: boolean }) {
  const link = `${window.location.origin}/play/${code}`;
  const message = sw
    ? `Njoo tucheze ${BRAND_NAME}. Fungua kiungo hiki kwenye simu yako: ${link}\nMsimbo wa chumba: ${code}`
    : `Come and play ${BRAND_NAME} with me. Open this on your phone: ${link}\nRoom code: ${code}`;
  return (
    <section aria-label={sw ? 'Waalike wengine' : 'Invite the others'} className="p-4 rounded-2xl bg-panel space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0 space-y-2">
          <p className="text-sm text-soft">{sw ? 'Msimbo wa chumba' : 'Room code'}</p>
          <NumberPlate code={code} className="text-4xl" />
        </div>
        <div className="p-2 bg-white rounded-xl shrink-0">
          <QRCodeSVG value={link} size={104} bgColor="#ffffff" fgColor="#1a1420" />
        </div>
      </div>
      <a
        href={buildWhatsAppChatHref(message)}
        target="_blank"
        rel="noreferrer"
        className="w-full min-h-[52px] rounded-xl bg-leaf text-paper font-bold text-base flex items-center justify-center gap-2"
      >
        <MessageCircle className="w-5 h-5" />
        {sw ? 'Tuma kiungo kwa WhatsApp' : 'Send link on WhatsApp'}
      </a>
    </section>
  );
}
