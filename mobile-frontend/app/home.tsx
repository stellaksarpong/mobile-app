import { View, Text, StyleSheet, Button, ActivityIndicator } from "react-native";
import React, { useState } from "react";
import { healthAPI, debugAPI } from "../services/api";

export default function HomeScreen() {
	const [isChecking, setIsChecking] = useState(false);
	const [result, setResult] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);
	const baseUrl = debugAPI.getResolvedBaseUrl();
	const authPath = debugAPI.getAuthBasePath();

	const handlePing = async () => {
		setIsChecking(true);
		setResult(null);
		setError(null);
		try {
			const data = await healthAPI.ping();
			setResult(JSON.stringify(data));
		} catch (e: any) {
			setError(e?.message ?? String(e));
		} finally {
			setIsChecking(false);
		}
	};

	return (
		<View style={styles.container}>
			<Text style={styles.title}>Welcome to the Home Screen 🎉</Text>
			<Text style={styles.meta}>Base URL: {baseUrl}</Text>
			<Text style={styles.meta}>Auth Path: {authPath}</Text>
			<View style={{ height: 12 }} />
			{isChecking ? (
				<ActivityIndicator />
			) : (
				<Button title="Ping Backend" onPress={handlePing} />
			)}
			<View style={{ height: 12 }} />
			{result ? <Text style={styles.success}>Health: {result}</Text> : null}
			{error ? <Text style={styles.error}>Error: {error}</Text> : null}
		</View>
	);
}

const styles = StyleSheet.create({
	container: { flex: 1, justifyContent: "center", alignItems: "center", paddingHorizontal: 16 },
	title: { fontSize: 20, marginBottom: 8 },
	meta: { fontSize: 12, color: "#666" },
	success: { marginTop: 8, color: "#0a7" },
	error: { marginTop: 8, color: "#c00" },
});
