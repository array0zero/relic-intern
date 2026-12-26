import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

/** 見た目のみ。Supabase Authへの接続は次の段階で行う。 */
export function LoginPage() {
  const [submitted, setSubmitted] = useState(false)
  return (
    <Card className="mx-auto max-w-xl">
      <h1 className="text-3xl">施設の方のログイン</h1>
      <p className="mt-2 mb-5">ログインしなくても、ゲームは遊べます。</p>
      <form
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault()
          setSubmitted(true)
        }}
      >
        <div className="grid gap-1">
          <Label htmlFor="email">メールアドレス</Label>
          <Input id="email" type="email" autoComplete="username" required />
        </div>
        <div className="grid gap-1">
          <Label htmlFor="password">パスワード</Label>
          <Input id="password" type="password" autoComplete="current-password" required />
        </div>
        {submitted && <p role="status" className="rounded-2xl bg-secondary p-4 font-bold">ログイン機能は準備中です。</p>}
        <Button type="submit">ログイン</Button>
        <Button asChild variant="outline"><Link to="/">ログインせずに遊ぶ</Link></Button>
      </form>
    </Card>
  )
}
