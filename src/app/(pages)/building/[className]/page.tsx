type Props = { params: Promise<{ className: string }> }

export default async function Page({ params }: Props) {
	const { className } = await params
	return (
		<div className="text-primary">
			<div>Item: {className}</div>
		</div>
	)
}
