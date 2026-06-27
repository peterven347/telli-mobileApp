export function sectionDate(dateString) {
	// Cassandra generated id
	if (!dateString || dateString.length < 8) return null;
	const now = new Date();
	let date = null;
	if (dateString.includes('-')) {
		try {
			const parts = dateString.split('-');
			if (parts.length < 3) return null;
			const timeLow = BigInt('0x' + parts[0]);
			const timeMid = BigInt('0x' + parts[1]);
			const timeHiAndVersion = BigInt('0x' + parts[2]);
			const timeHi = timeHiAndVersion & 0x0fffn; // lower 12 bits are timestamp
			const timestamp100ns = (timeHi << 48n) | (timeMid << 32n) | timeLow;
			const UUID_EPOCH_DIFF = 0x01B21DD213814000n; // difference in 100-ns intervals
			const ms = Number((timestamp100ns - UUID_EPOCH_DIFF) / 10000n);
			date = new Date(ms);
		} catch {
			return null;
		}
	}
	// Mongo generated id
	else if (/^[0-9a-fA-F]{8}/.test(dateString)) {
		const timestampHex = dateString.substring(0, 8);
		const timestamp = parseInt(timestampHex, 16);
		date = new Date(timestamp * 1000);
	} else {
		return null;
	}

	if (!date) return null;

	const diffMs = now.getTime() - date.getTime();
	const msPerMinute = 60 * 1000;
	const msPerHour = 60 * msPerMinute;
	const msPerDay = 24 * msPerHour;
	const msPerWeek = 7 * msPerDay;

	const formatTime = (d) => d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
	const formatDate = (d) => d.toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' });

	if (diffMs < msPerDay && now.getDate() === date.getDate()) {
		return formatTime(date);
	} else if (diffMs < msPerDay * 2 && now.getDate() - date.getDate() === 1) {
		return "Yesterday";
	} else if (diffMs < msPerWeek) {
		// const daysAgo = Math.floor(diffMs / msPerDay);
		// return `${daysAgo} days ago`;
		return `${date.toLocaleDateString([], { weekday: 'short' })} ${formatTime(date)}`;
	} else {
		return formatDate(date);
	}
}

export function chatDate(input) {
	const date = parseInt(input) instanceof Date ? parseInt(input) : new Date(parseInt(input));
	const now = new Date();

	const msPerDay = 24 * 60 * 60 * 1000;
	const msPerWeek = 7 * msPerDay;
	const diffMs = now - date;

	const formatTime = (d) =>
		d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

	const formatDate = (d) =>
		d.toLocaleDateString([], {
			year: 'numeric',
			month: 'short',
			day: 'numeric',
		});

	if (
		diffMs < msPerDay &&
		now.toDateString() === new Date(date).toDateString()
	) {
		return "Today";
	}

	const yesterday = new Date(now);
	yesterday.setDate(now.getDate() - 1);
	if (new Date(date).toDateString() === yesterday.toDateString()) {
		return "yesterday";
	}

	if (diffMs < msPerWeek) {
		return `${new Date(date).toLocaleDateString([], { weekday: 'short' })} ${formatTime(date)}`;
	}

	return formatDate(date);
}

export function postDate(dateString) {
	if (!dateString || dateString.length < 8) return null;
	const now = new Date();

	const timestampHex = dateString.substring(0, 8)
	const timestamp = parseInt(timestampHex, 16)
	const date = new Date(timestamp * 1000)

	const diffMs = now - date;
	const msPerMinute = 60 * 1000;
	const msPerHour = 60 * msPerMinute;
	const msPerDay = 24 * msPerHour;
	const msPerWeek = 7 * msPerDay;
	const msPerMonth = 30 * msPerDay;
	const msPerYear = 365 * msPerDay;

	if (diffMs < msPerMinute) {
		return "just now";
	}

	if (diffMs < msPerHour) {
		const minutes = Math.floor(diffMs / msPerMinute);
		return `${minutes} min${minutes !== 1 ? "s" : ""} ago`;
	}

	if (diffMs < msPerDay) {
		const hours = Math.floor(diffMs / msPerHour);
		return `${hours} hr${hours !== 1 ? "s" : ""} ago`;
	}

	if (diffMs < msPerWeek) {
		const days = Math.floor(diffMs / msPerDay);
		return `${days} day${days !== 1 ? "s" : ""} ago`;
	}

	if (diffMs < msPerMonth) {
		const weeks = Math.floor(diffMs / msPerWeek);
		return `${weeks} wk${weeks !== 1 ? "s" : ""} ago`;
	}

	if (diffMs < msPerYear) {
		const months = Math.floor(diffMs / msPerMonth);
		return `${months} month${months !== 1 ? "s" : ""} ago`;
	}

	const years = Math.floor(diffMs / msPerYear);
	return `${years} year${years !== 1 ? "s" : ""} ago`;
}


