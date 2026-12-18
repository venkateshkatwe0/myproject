async function login(username, password) {
    const response = await fetch(
        `${API_BASE_URL}/login`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded"
            },
            body: new URLSearchParams({
                username: username,
                password: password
            }),
            credentials: "include"
        }
    );

    const result = await response.json();
    console.log(result);
}