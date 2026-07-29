import * as Dialog from "@radix-ui/react-dialog";
import * as Tabs from "@radix-ui/react-tabs";
import { Briefcase, Dna, Footprints, Shield, Sparkles, UserRound, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { CharacterId, CultivationDuty, Occupation } from "../../../../packages/domain-common/src/index.js";
import { cultivationName, DUTY_NAMES, MARTIAL_RANK_NAMES, nameOf, OCCUPATION_NAMES, selectCharacterProfile } from "../../../../packages/game-read-model/src/index.js";
import { useGameSession } from "../session/GameSession.js";
import { Button, Card, ConfirmDialog, Empty, Hint, Metric, Progress, format } from "./ui.js";

const occupations: Occupation[] = ["farmer", "trader", "teacher", "scholar", "physician", "trainer", "artisan"];
const duties: CultivationDuty[] = ["cultivate", "guard", "teach", "spirit_farming", "sect_service", "conceal"];

export function CharacterSheet({ id }: { id: CharacterId }) {
  const { state, run, status } = useGameSession();
  const navigate = useNavigate();
  const [occupation, setOccupation] = useState<Occupation>("farmer");
  const [confirmBreakthrough, setConfirmBreakthrough] = useState(false);
  const profile = state ? selectCharacterProfile(state, id) : undefined;
  useEffect(() => { if (profile?.person.occupation && profile.person.occupation !== "cultivator") setOccupation(profile.person.occupation); }, [profile?.person.occupation]);
  if (!state || !profile) return null;
  const { person, parents, spouses, children, benefits, breakthrough } = profile;
  const close = () => navigate("/clan/members");
  const busy = status === "running" || status === "cancelling";
  const enterLife = async () => {
    if (state.perspective.mode === "character" && state.perspective.controlledCharacterId === id) { navigate("/life"); return; }
    const result = await run({ type: "ENTER_CHARACTER", characterId: id });
    if (result?.state.perspective.controlledCharacterId === id) navigate("/life");
  };
  return <Dialog.Root open onOpenChange={open => !open && close()}>
    <Dialog.Portal>
      <Dialog.Overlay className="dialog-overlay" />
      <Dialog.Content className="character-sheet" aria-describedby={undefined}>
        <Dialog.Close className="sheet-close" aria-label="Đóng hồ sơ"><X /></Dialog.Close>
        <header className={`profile-head ${person.cultivation ? "spirit" : ""}`}>
          <span className={`avatar ${person.cultivation ? "spirit" : "martial"}`}>{person.cultivation ? <Sparkles /> : <UserRound />}</span>
          <div><small>{person.householdRole === "servant" ? "Nhân sự thuê" : `Đời thứ ${person.identity.generation}`}</small><Dialog.Title>{nameOf(person)}</Dialog.Title><p>{profile.age} tuổi · {person.identity.gender === "male" ? "Nam" : "Nữ"} · ID {person.id}</p></div>
        </header>
        <div className="sheet-metrics"><Metric label="Trí" value={format(person.attributes.intelligence, 0)} /><Metric label="Sức" value={format(person.attributes.health, 0)} /><Metric label="Võ" value={format(person.skills.martialArts, 0)} /></div>
        <Button variant="secondary" icon={<Footprints />} disabled={busy || person.householdRole !== "clan_member" || profile.age < 12 || Boolean(state.perspective.action || state.perspective.pendingEvent)} onClick={() => void enterLife()}>
          {state.perspective.controlledCharacterId === id ? "Trở lại Nhân sinh" : "Nhập thân nhân vật này"}
        </Button>
        <Tabs.Root defaultValue="summary" className="sheet-tabs">
          <Tabs.List aria-label="Nội dung hồ sơ"><Tabs.Trigger value="summary">Tổng quan</Tabs.Trigger><Tabs.Trigger value="work">Công việc</Tabs.Trigger><Tabs.Trigger value="relations">Quan hệ</Tabs.Trigger><Tabs.Trigger value="history">Lịch sử</Tabs.Trigger></Tabs.List>
          <Tabs.Content value="summary">
            <div className="detail-list">
              <span><small>Võ đạo</small><b>{MARTIAL_RANK_NAMES[person.martialRank]}</b></span>
              <span><small>Tiên đạo</small><b>{cultivationName(person)}</b></span>
              <span><small>Cống hiến</small><b>{format(person.contributionPoints)} hiện có · {format(person.totalContributionPoints ?? person.contributionPoints)} tích lũy</b></span>
              <span><small>Vai trò</small><b>{person.cultivation ? DUTY_NAMES[person.cultivation.duty] : person.occupation ? OCCUPATION_NAMES[person.occupation] : "Nội vụ"}</b></span>
              <span><small>Sức khỏe</small><b>{person.healthConditions.length ? person.healthConditions.map(condition => `${condition.name ?? condition.id} (${condition.remainingMonths} tháng)`).join(", ") : "Ổn định"}</b></span>
              {person.pregnancy && <span><small>Thai kỳ</small><b>Tháng {state.clock.totalMonths - person.pregnancy.conceivedAtMonth + 1}/9 · dự sinh tháng {person.pregnancy.dueAtMonth}</b></span>}
              {person.currentActivityId && <span><small>Activity</small><b>{state.activities[person.currentActivityId]?.type ?? person.currentActivityId}</b></span>}
            </div>
            {benefits && <Card title="Lợi ích cho gia tộc" eyebrow="Payoff hiện tại"><ul className="report-list">{benefits.lines.map(line => <li key={line}>{line}</li>)}</ul></Card>}
          </Tabs.Content>
          <Tabs.Content value="work">
            {person.cultivation ? <div className="action-panel spirit-panel">
              <label><span>Nhiệm vụ tiên đạo</span><select value={person.cultivation.duty} disabled={busy} onChange={event => void run({ type: "SET_CULTIVATION_DUTY", characterId: id, duty: event.target.value as CultivationDuty })}>{duties.map(duty => <option value={duty} key={duty}>{DUTY_NAMES[duty]}</option>)}</select></label>
              {breakthrough?.target ? <>
                <div className="quote"><b>Mục tiêu kế tiếp</b><span>{breakthrough.target.realm === "foundation_establishment" ? "Trúc Cơ" : breakthrough.target.realm === "qi_refining" ? `Luyện Khí tầng ${breakthrough.target.layer}` : "Dẫn Khí"}</span><small>{breakthrough.target.cost} linh thực · {breakthrough.target.days} ngày · rủi ro {format(breakthrough.target.risk * 100)}%</small></div>
                <Progress value={person.cultivation.progress} max={breakthrough.target.progress} tone="spirit" label="Tiến độ tu luyện" />
                {!breakthrough.canStart && <Hint tone="warning">{breakthrough.blockReason}</Hint>}
                <Button variant="spirit" disabled={!breakthrough.canStart || busy} onClick={() => setConfirmBreakthrough(true)}>Bắt đầu phá cảnh</Button>
              </> : <Hint>Đã đạt trần cảnh giới hiện tại.</Hint>}
            </div> : <div className="action-panel">
              <label><span>Nghề nghiệp</span><select value={occupation} disabled={busy} onChange={event => setOccupation(event.target.value as Occupation)}>{occupations.map(item => <option value={item} key={item}>{OCCUPATION_NAMES[item]}</option>)}</select></label>
              <div className="quote"><b>Phân công mới</b><span>{OCCUPATION_NAMES[occupation]}</span><small>Hiệu lực ngay; quản gia có thể đổi lại trong chế độ Hỗ trợ/Toàn quyền.</small></div>
              <Button icon={<Briefcase />} disabled={busy || Boolean(person.currentActivityId)} onClick={() => void run({ type: "SET_OCCUPATION", characterId: id, occupation })}>Gán nghề</Button>
              <div className="button-row"><Button variant="ghost" icon={<Shield />} disabled={busy} onClick={() => void run({ type: "START_MARTIAL_BREAKTHROUGH", characterId: id })}>Phá cảnh võ</Button><Button variant="ghost" disabled={busy} onClick={() => void run({ type: "SEARCH_MARTIAL_ART", characterId: id })}>Tìm võ học</Button></div>
            </div>}
          </Tabs.Content>
          <Tabs.Content value="relations">
            <RelationList label="Cha mẹ" people={parents} />
            <RelationList label="Phối ngẫu" people={spouses} />
            <RelationList label="Con cái" people={children} />
            <Link className="button button--ghost" to={`/clan/genealogy?focus=${person.id}`}><Dna />Xem trên gia phả</Link>
          </Tabs.Content>
          <Tabs.Content value="history">
            {!profile.history.length ? <Empty title="Chưa có đại sự">Những mốc đời quan trọng của nhân vật sẽ xuất hiện ở đây.</Empty> : <div className="timeline">{profile.history.map(item => <div className="timeline__item" key={item.id}><i /><span><small>Năm {Math.floor(item.month / 12) + 1}</small><b>{item.title}</b><p>{item.description}</p></span></div>)}</div>}
          </Tabs.Content>
        </Tabs.Root>
        <ConfirmDialog open={confirmBreakthrough} onOpenChange={setConfirmBreakthrough} title="Bắt đầu phá cảnh tiên đạo?" description={breakthrough?.target ? `Tiêu hao ${breakthrough.target.cost} linh thực trong ${breakthrough.target.days} ngày, với rủi ro ${format(breakthrough.target.risk * 100)}%.` : ""} confirmLabel="Bế quan phá cảnh" tone="spirit" onConfirm={() => void run({ type: "START_CULTIVATION_BREAKTHROUGH", characterId: id })} />
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}

function RelationList({ label, people }: { label: string; people: Array<{ id: CharacterId; identity: { firstName: string; familyName: string }; status: string }> }) {
  return <section className="relation-list"><h3>{label}</h3>{people.length ? people.map(person => <Link to={`/clan/members/${person.id}`} key={person.id}><UserRound /><span><b>{nameOf(person as never)}</b><small>{person.status === "alive" ? "Còn sống" : person.status === "dead" ? "Đã mất" : "Đã rời tộc"}</small></span></Link>) : <span>—</span>}</section>;
}
