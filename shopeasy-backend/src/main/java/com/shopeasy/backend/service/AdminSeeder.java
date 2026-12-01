package com.shopeasy.backend.service;

import com.shopeasy.backend.entity.User;
import com.shopeasy.backend.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class AdminSeeder implements CommandLineRunner {

    private final UserRepository userRepository;

    public AdminSeeder(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    public void run(String... args) {
        if (!userRepository.existsByEmail("admin@shopeasy.com")) {
            BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();

            User admin = new User(
                "ShopEasy Admin",
                "admin@shopeasy.com",
                encoder.encode("Admin@123"),
                "ADMIN"
            );

            userRepository.save(admin);
            System.out.println("ShopEasy Admin account created!");
        }
    }
}
