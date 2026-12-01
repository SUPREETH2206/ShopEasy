package com.shopeasy.backend.service;

import com.shopeasy.backend.dto.ProductRequest;
import com.shopeasy.backend.entity.Product;
import com.shopeasy.backend.entity.User;
import com.shopeasy.backend.repository.ProductRepository;
import com.shopeasy.backend.repository.UserRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class ProductService {

    private final ProductRepository productRepository;
    private final UserRepository userRepository;

    public ProductService(ProductRepository productRepository,
                          UserRepository userRepository) {
        this.productRepository = productRepository;
        this.userRepository = userRepository;
    }

    private void checkAdmin(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "Please login first"));

        if (!"ADMIN".equals(user.getRole())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "Only ADMIN can perform this action");
        }
    }

    public Product addProduct(ProductRequest request, String email) {
        checkAdmin(email);

        Product product = new Product(
                request.getProductName(),
                request.getCategory(),
                request.getPrice(),
                request.getQuantity()
        );

        return productRepository.save(product);
    }

    public List<Product> getAllProducts() {
        return productRepository.findAll();
    }

    public Product getProductById(Long id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Book not found"));
    }

    public Product updateProduct(Long id, ProductRequest request,
                                 String email) {
        checkAdmin(email);

        Product product = getProductById(id);

        product.setProductName(request.getProductName());
        product.setCategory(request.getCategory());
        product.setPrice(request.getPrice());
        product.setQuantity(request.getQuantity());

        return productRepository.save(product);
    }

    public void deleteProduct(Long id, String email) {
        checkAdmin(email);

        Product product = getProductById(id);
        productRepository.delete(product);
    }
}
