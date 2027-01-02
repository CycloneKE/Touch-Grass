import type { ReactNode } from 'react';
import { BRAND_NAME } from '../shared/brand';
import { ShieldCheck } from './icons';

/** Who is responsible for the game and what it saves. */
const OPERATOR_NAME = 'Joe Sylvester Mugoh';
/** Public: where people write about their personal information. */
const PRIVACY_CONTACT = 'touchgrasske@gmail.com';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-base font-bold text-fg">{title}</h2>
      {children}
    </section>
  );
}

function List({ children }: { children: ReactNode }) {
  return <ul className="list-disc pl-5 space-y-2">{children}</ul>;
}

function Term({ children }: { children: ReactNode }) {
  return <strong className="text-fg">{children}</strong>;
}

/**
 * Describes what the code really stores and sends. When a change saves or sends something new
 * about a person, change this page with it.
 */
export function PrivacyPolicy() {
  return (
    <article className="space-y-6">
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-accent">
          <ShieldCheck className="w-4 h-4" />
          <span>What we keep, who sees it and how to have it removed</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-display">Privacy Policy</h1>
        <p className="text-xs text-muted">Last updated: January 2027</p>
      </div>

      <div className="p-6 rounded-2xl bg-panel space-y-7 text-sm text-muted leading-relaxed">
        <Section title="1. The short version">
          <p>
            {BRAND_NAME} is run by <Term>{OPERATOR_NAME}</Term>. You can join a game with
            only a nickname. We save more about you only if you join the weekly board, start
            a group, sign in, send us a riddle or buy a pass. We show no adverts and use no advertising or
            visitor-tracking tools.
          </p>
        </Section>

        <Section title="2. Playing in a room">
          <p>
            Your nickname, animal, answers, bluffs and score are shown to the people in your game.
            They are held in the server&rsquo;s memory, not in our database, and are cleared after the
            room has been quiet for about 45 minutes. In pass-the-phone games, the names you
            type stay on that device. So do pub cup team names, unless the moderator connects a phone:
            then our server passes the names, scores and questions to that phone without saving them.
          </p>
          <p>
            To learn which questions are hard, we save totals for each question, such as how many
            people answered it and how many were right. These totals do not say who played, or which
            room or device was used.
          </p>
          <p>
            So that you do not meet the same questions again, your browser remembers which ones it has
            shown. It sends that list when you join a room or a duel. We use it to choose questions,
            keep it in memory and clear it with the room or duel.
          </p>
        </Section>

        <Section title="3. The weekly board is public">
          <p>
            Playing the daily quiz does not put you on the weekly board. If you say that you are 18 or
            over and choose to join, we save these in our database, and{' '}
            <Term>anyone who opens the board can see your nickname and points</Term>:
          </p>
          <List>
            <li>the nickname you choose, which should not be your full name;</li>
            <li>your points for each day of this week, and which small league you are in;</li>
            <li>a random number for your entry and a scrambled copy of a key held in your browser;</li>
            <li>how many people reported the nickname, and whether we have checked or removed it.</li>
          </List>
          <p>
            <Term>All of this is deleted when the week closes</Term>, on Sunday at midnight in Kenya.
            You can delete your entry sooner on the board itself. We do not save who sent a report.
          </p>
          <p>
            When anybody finishes the daily quiz, your browser sends us the answers so that we can tell
            you how you did next to others. We only add one to that day&rsquo;s total of people with the same
            number right, and do not save who it was. Those totals are deleted after about a week.
          </p>
        </Section>

        <Section title="4. If you sign in">
          <p>
            You can play every game without signing in. It is for hosts, for keeping your results and for
            sending us riddles.
          </p>
          <List>
            <li>
              <Term>Google:</Term> we save your name, email address, chosen animal, and the number of
              games you have played and won. For each game you finish, we also save the type of game,
              the question pack, language, score, position, number of players, right answers, how long
              it took and when.
            </li>
            <li>
              <Term>Discord, Twitch or GitHub, where offered:</Term> we receive your account number,
              name, username, email address and profile picture link. They are held in the
              server&rsquo;s memory for up to seven days, or until you sign out.
            </li>
            <li>
              <Term>Host accounts:</Term> if you host while signed in, we save your account number,
              name, email address, when you first and last visited, any passes, and the events you
              choose to save.
            </li>
          </List>
          <p>We never receive your password for any of these services.</p>
        </Section>

        <Section title="5. Questions a host writes">
          <p>
            Questions you write for your own event are shown to the players in that game. We do not
            add them to the game for other hosts. When you write them on your phone, our server holds
            them for up to six hours so that they reach the TV, and anyone who has that link or QR
            code can read and change them. If you save the event, they are kept with it: in your
            account if you are signed in, otherwise on your device. Please leave out private details
            about other people.
          </p>
        </Section>

        <Section title="6. Riddles and reports you send us">
          <p>
            You need to sign in to send a riddle. We use your account to check that you are signed in
            and to count the riddles you send in a day. That count is held in memory, and we do not save
            your account with the riddle. We save the riddle, its answer and explanation, your name, your
            county, your phone number or email address, the time you agreed, a random number that
            identifies your device, and, if you add them, the community it comes from and who taught
            it to you. We also keep our review notes and how many of your riddles were accepted.
          </p>
          <p>
            If we approve it, the riddle is public with your <Term>name, county, community and
            explanation</Term>. Your phone number or email address, and who taught you the riddle, are
            seen only by our reviewers.
          </p>
          <p>
            If you report a question, we save the question, your reason and the room code. We do not
            save your name with it.
          </p>
        </Section>

        <Section title="7. Paying for a pass">
          <p>
            When passes are on sale and you buy one, we send your phone number to Safaricom so that
            M-Pesa can ask you for payment. We save the amount, the pass, the date, the result, the
            M-Pesa receipt number and a partly hidden phone number such as 2547****5678. We do not
            save the full number, and we never see your M-Pesa PIN.
          </p>
        </Section>

        <Section title="8. Duels and links you share">
          <p>
            In a duel with a friend, your friend sees your nickname, animal, score and answers. Anyone with the
            invitation link or the six-number code can see the name of the person who started it, and
            can take the free place until the duel starts. We hold a duel in the server&rsquo;s memory, not in our database. An unused duel is
            cleared after about 12 hours, once somebody else starts one, or when the server restarts.
          </p>
          <p>
            If you play anyone online, the other person sees only an animal, a made-up name from our
            own list, your score and your answers. They never see a name you typed, and there is no
            chat.
          </p>
          <p>
            After a duel with a friend, each phone remembers the other&rsquo;s nickname and animal so
            that you can invite each other again. That list is kept on your phone. While the game is open
            and you are not in a room or a duel, your phone sends random codes from the list, without
            names, so that a friend on the list can see that you are here and invite you. A friend sees
            this only if you are on each other&rsquo;s lists. You can turn it off or remove a friend on
            the duel page. We do not save the codes or when you were here: they are gone from the
            server&rsquo;s memory when you leave.
          </p>
          <p>If you pick the light or the dark look, that choice is kept on your phone.</p>
          <p>
            The result link contains both players&rsquo; names, animals, scores and right or wrong
            answers, and anyone who has the link can see them. Nothing is sent to WhatsApp unless you
            tap to share.
          </p>
        </Section>

        <Section title="9. Groups and Ranked nights">
          <p>
            If you start a group, we save its name in our database, with the dates it was started and
            last played and whether it asked to be on the public board. For each Ranked night we save
            the date, the number of players and how many answers were right, in total and in each
            category. We do not save who is in the group, who played or how any one person did.
          </p>
          <p>
            <Term>Anyone with the group&rsquo;s link can see its name and results.</Term> It appears on
            the public board only if the group asks and we approve the name. The group at the top of that
            board when a month ends is also shown in our Hall of Fame, with its points, for as long as
            it is on the public board. Please do not use a
            person&rsquo;s full name. If somebody reports a group, we count the report and do not save
            who sent it.
          </p>
          <p>
            The browser that starts a group keeps a private key for it, and we save only a scrambled
            copy. Anyone given the keeper&rsquo;s link can look after the group, and can delete it at
            any time.
          </p>
        </Section>

        <Section title="10. What stays on your device">
          <p>
            Your browser remembers things such as your nickname and animal, your place in a
            room for up to 12 hours, daily streak, which
            questions you got right in each topic and the titles that earned you, recent
            results, your weekly board nickname and its private key, friends you have played in a duel (you can remove each one) and
            whether they can see that you are here,
            saved events, the groups you look after and their private keys, the questions shown lately,
            sound settings, whether you confirmed that
            everyone is 18 or over, and random numbers that recognise your device. Signing in also
            uses cookies or similar storage to keep you signed in. You can erase all of this by
            clearing this site&rsquo;s data in your browser. That does not remove anything saved in
            our database.
          </p>
        </Section>

        <Section title="11. Other companies involved">
          <List>
            <li>
              <Term>Google</Term> stores our database and runs Google sign-in. Your browser contacts Google when you open the game, so Google
              receives your internet address even if you do not sign in.
            </li>
            <li>
              <Term>Google&rsquo;s AI service</Term> receives the topic a host types when asking for an
              AI round, with the game settings. We do not send names or account details with it, so
              please do not type any.
            </li>
            <li>
              <Term>Discord, Twitch, GitHub and Safaricom</Term> are involved only if you sign in or pay
              through them.
            </li>
          </List>
          <p>
            These companies may handle information outside Kenya. We do not sell your information.
          </p>
          <p>
            Our own server also uses your internet address to limit how often some features can be
            used, for example in a day, or how many wrong duel codes can be tried in a minute. The game keeps those counts in memory, not in our database.
          </p>
        </Section>

        <Section title="12. Children">
          <p>
            Family games can be played with nicknames only. If you are under 18, please ask a parent
            or guardian before you sign in or send a riddle, and do not use
            your full name. The weekly board is only for people aged 18 or over, but we rely on
            what you tell us and do not check ages. A parent or guardian can ask us to remove a
            child&rsquo;s details using the contact below.
          </p>
        </Section>

        <Section title="13. How long we keep it">
          <p>
            Accounts, game results, riddles, reports and payment records do not
            have an automatic end date today. They stay until they are removed. You can delete a saved
            event yourself. For anything else, ask us.
          </p>
          <p>
            The weekly board is deleted every week, as section 3 says. Groups are different too. Each Ranked night is deleted after 400 days, about 13 months, so that
            a group can look back on its whole year in January. A group is deleted after 90 days
            without a Ranked night, or sooner if its keeper deletes it. A group in the Hall of Fame has
            no end date while it is on the public board. It stays until its keeper deletes it, asks us
            to, or takes it off that board, when the 90 days apply again.
          </p>
        </Section>

        <Section title="14. Your rights and how to reach us">
          <p>
            Under Kenya&rsquo;s Data Protection Act, 2019, you can ask what we hold about you, ask for a
            copy, object to how it is used, and ask us to correct or delete information that is false
            or misleading. You can also ask us to take down your weekly board entry, account or riddle, or a
            group that names you.
          </p>
          <p>
            Write to{' '}
            <a
              href={`mailto:${PRIVACY_CONTACT}`}
              className="text-accent font-semibold hover:underline"
            >
              {PRIVACY_CONTACT}
            </a>
            . For a
            weekly board entry, include the nickname so that we can find the right one.
          </p>
          <p>
            If you are not satisfied, you can complain to the{' '}
            <a
              href="https://www.odpc.go.ke/file-a-complaint"
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent font-semibold hover:underline"
            >
              Office of the Data Protection Commissioner
            </a>
            .
          </p>
        </Section>
      </div>
    </article>
  );
}
